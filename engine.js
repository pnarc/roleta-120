// Motor de cálculo da roleta (0 a 36). Percorre todas as rodadas por ordem e,
// em cada uma, faz a previsão ANTES de ver o número que saiu.
(function (root) {
  const N = 37, PICKS = 9, CHANCE = PICKS / N, MAX = 120;
  const WHEEL = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const POS = []; WHEEL.forEach((n, i) => { POS[n] = i; });
  const METHODS = [
    { id: 'acaso', name: 'Acaso', desc: 'Todos os números com a mesma hipótese, 1 em 37.' },
    { id: 'total', name: 'Frequência total', desc: 'Os que saíram mais vezes em todas as sessões.' },
    { id: 'recente', name: 'Frequência recente', desc: 'Os mais frequentes, com mais peso para as últimas rodadas.' },
    { id: 'sessao', name: 'Frequência na sessão', desc: 'Os mais frequentes só na sessão atual.' },
    { id: 'seguinte', name: 'Número seguinte', desc: 'Os que costumam sair a seguir ao último número.' },
    { id: 'zona', name: 'Zona da roda', desc: 'Os vizinhos, na roda, dos números mais frequentes.' },
    { id: 'salto', name: 'Salto na roda', desc: 'A distância habitual entre um número e o seguinte.' },
    { id: 'atraso', name: 'Em atraso', desc: 'Os que não saem há mais rodadas.' },
  ];
  const M = METHODS.length, SHARE = 0.005, DECAY = 0.98, KERNEL = [0.4, 0.2, 0.1];
  const zeros = n => new Float64Array(n);

  function create() {
    return { spins: 0, total: zeros(N), recent: zeros(N), recentSum: 0, session: zeros(N), sessionN: 0,
      after: zeros(N * N), afterN: zeros(N), jump: zeros(N), jumpN: 0, seen: new Int32Array(N).fill(-1),
      last: -1, w: zeros(M).fill(1 / M), P: METHODS.map(() => zeros(N)), mix: zeros(N) };
  }
  function startSession(s) { s.session.fill(0); s.sessionN = 0; s.last = -1; }

  // Preenche s.P (uma distribuição por método) e s.mix (média ponderada).
  function predict(s) {
    const P = s.P, L = s.last;
    let gapSum = 0;
    for (let n = 0; n < N; n++) {
      P[0][n] = 1 / N;
      P[1][n] = (s.total[n] + 1) / (s.spins + N);
      P[2][n] = (s.recent[n] + 1) / (s.recentSum + N);
      P[3][n] = (s.session[n] + 1) / (s.sessionN + N);
      P[4][n] = L < 0 ? 1 / N : (s.after[L * N + n] + 1) / (s.afterN[L] + N);
      let z = 0; const i = POS[n];
      for (let d = -2; d <= 2; d++) z += KERNEL[Math.abs(d)] * s.total[WHEEL[(i + d + N) % N]];
      P[5][n] = (z + 1) / (s.spins + N);
      P[6][n] = L < 0 ? 1 / N : (s.jump[(i - POS[L] + N) % N] + 1) / (s.jumpN + N);
      P[7][n] = 1 + Math.min(s.spins - 1 - s.seen[n], 4 * N) / N;
      gapSum += P[7][n];
    }
    for (let n = 0; n < N; n++) {
      P[7][n] /= gapSum;
      let v = 0; for (let m = 0; m < M; m++) v += s.w[m] * P[m][n];
      s.mix[n] = v;
    }
  }
  // Os `picks` maiores. Empates: mais saídas no total, depois o que saiu há menos tempo.
  function best(s, p, picks) {
    const better = (a, b) => Math.abs(p[a] - p[b]) > 1e-12 ? p[a] > p[b]
      : s.total[a] !== s.total[b] ? s.total[a] > s.total[b] : s.seen[a] > s.seen[b];
    const out = [];
    for (let n = 0; n < N; n++) {
      let k = out.length; while (k > 0 && better(n, out[k - 1])) k--;
      if (k < picks) { out.splice(k, 0, n); if (out.length > picks) out.pop(); }
    }
    return out;
  }
  // Aprende com o número que saiu: primeiro os pesos, depois as contagens.
  function learn(s, x) {
    let sum = 0;
    for (let m = 0; m < M; m++) { s.w[m] *= s.P[m][x]; sum += s.w[m]; }
    for (let m = 0; m < M; m++) s.w[m] = (1 - SHARE) * s.w[m] / sum + SHARE / M;
    s.total[x]++; s.session[x]++; s.sessionN++;
    for (let n = 0; n < N; n++) s.recent[n] *= DECAY;
    s.recent[x]++; s.recentSum = s.recentSum * DECAY + 1;
    if (s.last >= 0) { s.after[s.last * N + x]++; s.afterN[s.last]++; s.jump[(POS[x] - POS[s.last] + N) % N]++; s.jumpN++; }
    s.seen[x] = s.spins; s.last = x; s.spins++;
  }
  // sessions: [{id, nums}] por ordem; a última é a que está a decorrer.
  // picks: quantos números sugerir. Sem ele são 9, que é o que a versão da Play Store usa.
  function replay(sessions, picks = PICKS) {
    const s = create(), hits = zeros(M), out = { rounds: {}, tested: 0, hits: 0 };
    for (const ses of sessions) {
      startSession(s);
      const list = out.rounds[ses.id] = [];
      for (const x of ses.nums) {
        predict(s);
        let rank = null; // null: ainda não havia dados para prever
        if (s.spins > 0) {
          rank = best(s, s.mix, picks).indexOf(x) + 1;
          out.tested++; if (rank) out.hits++;
          for (let m = 1; m < M; m++) if (best(s, s.P[m], picks).includes(x)) hits[m]++;
        }
        list.push(rank);
        learn(s, x);
      }
    }
    if (!sessions.length) startSession(s);
    predict(s);
    out.next = s.spins ? best(s, s.mix, picks).map(n => ({ n, p: s.mix[n] })) : [];
    out.mix = Array.from(s.mix); out.spins = s.spins; out.total = Array.from(s.total);
    out.methods = METHODS.map((m, i) => ({ ...m, weight: s.w[i], hits: hits[i] }));
    return out;
  }
  const api = { N, MAX, PICKS, CHANCE, WHEEL, METHODS, replay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Roleta = api;
})(typeof self !== 'undefined' ? self : this);
