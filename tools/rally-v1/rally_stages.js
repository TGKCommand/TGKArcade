/* (RALLY 3.5A, STAFF PREVIEW ONLY) the stages to choose from. d: the course the game's own generator makes for that day; wx: the weather shown (picture only: grip is the gravel's own); wear: how people dress for it; pal: the road's colors, dry soil, damp soil, stones; dust: how much dust it raises and its color */
window.TGKRallyStages = {
  pine: { n: 'Pine Ridge Rally', t: 'Forest, clear', d: '2027-01-29', wear: 'mild', pal: [[.702, .604, .471], [.553, .451, .333], [.76, .725, .66]], dust: [1, .80, .71, .57] },
  rain: { n: 'Wet Woods Rally', t: 'Forest, rain', d: '2027-01-09', wx: 'rain', wear: 'rain', pal: [[.48, .39, .29], [.34, .265, .19], [.56, .52, .46]], dust: [.18, .50, .43, .35] },
  alps: { n: 'High Alps Rally', t: 'Alps, snow', d: '2027-01-01', wx: 'snow', wear: 'cold', pal: [[.56, .53, .51], [.37, .335, .31], [.72, .74, .78]], dust: [.55, .92, .94, .97] },
  desert: { n: 'Red Sands Rally', t: 'Desert, dusty', d: '2027-01-04', wx: 'dusty', wear: 'hot', pal: [[.80, .61, .41], [.66, .46, .29], [.80, .67, .52]], dust: [1.35, .86, .68, .48] },
  coast: { n: 'Coast Road Rally', t: 'Beach, sunny', d: '2027-01-05', wx: 'clear', wear: 'hot', pal: [[.83, .75, .59], [.69, .59, .44], [.86, .82, .73]], dust: [1.1, .88, .81, .67] },
  farm: { n: 'Green Valley Rally', t: 'Farmland, mist', d: '2027-01-31', wx: 'mist', wear: 'mild', pal: [[.62, .50, .37], [.45, .345, .245], [.67, .63, .56]], dust: [.7, .70, .60, .47] }
};
(function () { var m = /[?&]stage=(\w+)/.exec(location.search || ''), S = TGKRallyStages; window.__rlStage = S[m && m[1]] || S.pine; window.__rlKey = S[m && m[1]] ? m[1] : 'pine'; var G = __rlStage; if (G.wx && !window.__wx) window.__wx = { plan: [{ t: -120, over: 1, kind: G.wx, amt: G.wx === 'rain' ? 0.55 : G.wx === 'snow' ? 0.4 : undefined }] }; })();
