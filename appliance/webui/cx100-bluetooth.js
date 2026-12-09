
  // ---- CX100 add-on (appliance/webui/cx100-bluetooth.js, appended by build_webui.py) ----
  // Paired devices on the Bluetooth page, each with a two-tap Remove (BlueZ forgets it).
  // Reads source.bluetooth.devices from cx100d's /api/speaker/status.
  (() => {
    const content = document.getElementById('spk-bluetooth-content');
    if (!content) return;
    const list = document.createElement('div');
    list.id = 'cx100-bt-devices';
    list.className = 'terminal-output';
    content.appendChild(list);

    let armed = null;        // address whose Remove was tapped once
    let armedTimer = null;
    let lastKey = '';

    function line(text) {
      const div = document.createElement('div');
      div.className = 'terminal-line';
      const span = document.createElement('span');
      span.className = 'terminal-output-text ibm-plex-mono-regular';
      span.textContent = text;
      div.appendChild(span);
      return div;
    }

    function render(devices) {
      const key = JSON.stringify(devices) + '|' + armed;
      if (key === lastKey) return;
      lastKey = key;
      list.replaceChildren(line('paired: ' + (devices.length ? '' : 'none')));
      for (const d of devices) {
        const row = document.createElement('div');
        row.className = 'cx100-bt-row';
        const state = d.playing ? 'streaming' : d.connected ? 'connected' : 'paired';
        row.appendChild(line(`${d.name} · ${state}`));
        const btn = document.createElement('button');
        btn.className = 'setting-button small';
        btn.textContent = armed === d.address ? 'Confirm' : 'Remove';
        btn.addEventListener('click', () => onRemove(d.address));
        row.appendChild(btn);
        list.appendChild(row);
      }
    }

    async function refresh() {
      try {
        const res = await fetch('/api/speaker/status');
        if (!res.ok) return;
        const s = await res.json();
        render(s?.source?.bluetooth?.devices || []);
      } catch (_) { /* keep the last list */ }
    }

    async function onRemove(address) {
      if (armed !== address) {
        armed = address;
        window.clearTimeout(armedTimer);
        armedTimer = window.setTimeout(() => { armed = null; refresh(); }, 4000);
        lastKey = '';
        refresh();
        return;
      }
      armed = null;
      window.clearTimeout(armedTimer);
      try {
        await fetch('/api/speaker/bluetooth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'action=remove&address=' + encodeURIComponent(address)
        });
      } catch (_) { /* the next refresh shows the truth */ }
      lastKey = '';
      refresh();
    }

    refresh();
    window.setInterval(() => {
      if (!document.hidden && list.offsetParent !== null) refresh();
    }, 3000);
  })();
