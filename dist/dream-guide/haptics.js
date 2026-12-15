// Concept only. The two views draw the same timing diagram, without driving a motor.
window.caneRhythm = (() => {
  function describe(angle) {
    const beats = angle === 0 ? 0 : Math.abs(angle) < 30 ? 2 : 3;
    const signal = ['振动停止', '', '短振两下', '短振三下'][beats];
    const status = beats ? (angle < 0 ? '向左偏离' : '向右偏离') : '方向回正';
    return { beats, status, signal };
  }
  function draw(container, beats) {
    const taps = beats === 'ground';
    const centers = taps ? [3, 23, 45, 66] : beats === 3 ? [21, 36, 51] : beats === 2 ? [28, 43] : [];
    const count = 72;
    if (!container.children.length) {
      const batch = document.createDocumentFragment();
      for (let i=0; i<count; i++) batch.appendChild(document.createElement('i'));
      container.appendChild(batch);
    }
    for (let i=0; i<count; i++) {
      let amplitude=0;
      centers.forEach((center, index) => {
        const d=i-center;
        if (taps && d>=0 && d<12) amplitude=(index%2 ? .66 : .96)*Math.exp(-d/3.2);
        if (!taps && Math.abs(d)<6) amplitude=.88*Math.cos(d*Math.PI/12);
      });
      const line=container.children[i];
      line.style.height=(4+96*amplitude)+'%';
      line.style.opacity=amplitude?'1':'.45';
    }
    container.dataset.rhythm=String(beats);
  }
  return {describe,draw};
})();
