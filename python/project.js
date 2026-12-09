/* Learn Python: project courses, where lessons build real files.
   A project chapter has ch.project = {name, folder, files: [{name, doc, optional}], readme, readmeWeb,
   static: [{name, text}], gitignore}.
   Each of its lessons edits one part (L.part) of one file (L.file). A file is its parts in order of
   first appearance, with top-level imports gathered at the top under the file's docstring.
   Runs and exports use the learner's code for a part once every earlier lesson on that part is
   done, and the sample solution otherwise, so a project always runs. */
(function () {
  "use strict";
  var P = {};

  /* Fills in, for each project chapter: ch.parts = [{id, file, lessons: [L...]}] in order. */
  P.setup = function (COURSE) {
    COURSE.forEach(function (ch) {
      if (!ch.project) return;
      var parts = [], byId = {};
      ch.lessons.forEach(function (L) {
        if (!byId[L.part]) { byId[L.part] = { id: L.part, file: L.file, lessons: [] }; parts.push(byId[L.part]); }
        byId[L.part].lessons.push(L);
      });
      ch.parts = parts;
      ch.partById = byId;
    });
  };

  /* The code for a part as seen from a lesson at position idx (or after the whole project, idx = Infinity).
     Returns {code, sample} where sample is true when the sample solution stood in. */
  P.partCode = function (part, idx, S) {
    var before = part.lessons.filter(function (L) { return L.idx < idx; });
    if (!before.length) return null;
    var mine = S.parts[part.id];
    /* For export, the optional extra lessons at the end don't count: the learner's finished app is
       theirs whether or not they went on to customize it. */
    var need = idx === Infinity ? before.filter(function (L) { return !L.extra; }) : before;
    var allDone = need.every(function (L) { return S.done[L.id]; });
    if (allDone && typeof mine === "string" && mine.trim()) return { code: mine, sample: false };
    var ref = idx === Infinity && need.length ? need[need.length - 1] : before[before.length - 1];
    return { code: ref.solution, sample: true };
  };

  var IMPORT = /^(import\s+\S|from\s+\S+\s+import\s)/;
  /* Joins parts into a file: docstring, imports (merged, standard library first, then the
     project's own modules), then the parts. */
  P.assemble = function (doc, codes, local) {
    var plain = [], froms = {}, order = [], bodies = [];
    codes.forEach(function (code) {
      var keep = [];
      String(code).replace(/\r/g, "").split("\n").forEach(function (line) {
        var m;
        if (!IMPORT.test(line) || /[(\\]\s*$/.test(line) || /#/.test(line)) { keep.push(line); return; }
        if ((m = /^from\s+(\S+)\s+import\s+(.+)$/.exec(line.trim()))) {
          if (!froms[m[1]]) { froms[m[1]] = []; order.push(m[1]); }
          m[2].split(",").forEach(function (n) { n = n.trim(); if (n && froms[m[1]].indexOf(n) < 0) froms[m[1]].push(n); });
        } else if (plain.indexOf(line.trim()) < 0) plain.push(line.trim());
      });
      var body = keep.join("\n").replace(/^(\s*\n)+/, "").replace(/\s+$/, "");
      if (body.trim()) bodies.push(body);
    });
    var isLocal = function (line) { var m = /^(?:from|import)\s+([\w.]+)/.exec(line); return !!(m && local && local.indexOf(m[1].split(".")[0]) >= 0); };
    var all = plain.concat(order.map(function (mod) { return "from " + mod + " import " + froms[mod].join(", "); }));
    var std = all.filter(function (l) { return !isLocal(l); }), own = all.filter(isLocal);
    var groups = [std, own].filter(function (g) { return g.length; }).map(function (g) { return g.join("\n"); });
    var out = doc ? '"""' + doc + '"""\n' : "";
    if (groups.length) out += (out ? "\n" : "") + groups.join("\n\n") + "\n";
    if (bodies.length) out += (out ? "\n\n" : "") + bodies.join("\n\n\n") + "\n";
    return out;
  };

  function fileDoc(ch, name) {
    var f = ch.project.files.filter(function (x) { return x.name === name; })[0];
    return f ? f.doc : "";
  }

  /* Builds one file from its parts as seen from lesson position idx. Returns {text, sample: [part ids]}. */
  P.buildFile = function (ch, name, idx, S, stopAt) {
    var codes = [], sample = [];
    for (var i = 0; i < ch.parts.length; i++) {
      var part = ch.parts[i];
      if (part.file !== name) continue;
      if (stopAt && part.id === stopAt) break;
      var c = P.partCode(part, idx, S);
      if (!c) continue;
      codes.push(c.code);
      if (c.sample) sample.push(part.id);
    }
    var local = ch.project.files.map(function (f) { return f.name.replace(/\.py$/, ""); });
    return { text: codes.length ? P.assemble(fileDoc(ch, name), codes, local) : "", codes: codes, sample: sample };
  };

  /* What a lesson's code runs with: pre (earlier parts of its own file) and files (the other files). */
  P.context = function (L, S) {
    var ch = L.ch, files = {}, sample = [];
    var own = P.buildFile(ch, L.file, L.idx, S, L.part);
    sample = sample.concat(own.sample);
    var inOptional = ch.project.files.some(function (f) { return f.optional && f.name === L.file; });
    ch.project.files.forEach(function (f) {
      if (f.name === L.file) return;
      if (f.optional && !inOptional && !P.started(ch, f.name, S)) return;
      var b = P.buildFile(ch, f.name, L.idx, S);
      if (b.text) { files[f.name] = b.text; sample = sample.concat(b.sample); }
    });
    /* Examples in the lesson text run on their own, but can import any file built so far, including
       the earlier parts of this lesson's own file. */
    var exFiles = {};
    Object.keys(files).forEach(function (k) { exFiles[k] = files[k]; });
    if (own.text) exFiles[L.file] = own.text;
    return { pre: own.codes.join("\n\n"), files: files, file: L.file, sample: sample, exampleFiles: exFiles };
  };

  /* The learner's code for a lesson's part when the lesson opens: their saved code with this
     lesson's new stub added if it isn't there yet, or the starter. */
  P.openCode = function (L, S) {
    var mine = S.parts[L.part];
    if (typeof mine !== "string" || !mine.trim()) return L.starter;
    if (L.stub && L.stubIf && mine.indexOf(L.stubIf) < 0) {
      var lines = mine.replace(/\s+$/, "").split("\n"), at = -1;
      for (var i = 0; i < lines.length; i++) if (/^if\s+__name__/.test(lines[i])) { at = i; break; }
      if (at >= 0) {
        var head = lines.slice(0, at).join("\n").replace(/\s+$/, ""), tail = lines.slice(at).join("\n");
        return head + "\n" + L.stub.replace(/\s+$/, "") + "\n\n\n" + tail + "\n";
      }
      return lines.join("\n") + "\n" + L.stub.replace(/\s+$/, "") + "\n";
    }
    return mine;
  };

  /* Every file of the finished project, for export. */
  /* A file marked optional (the web page) is only part of the project once the learner has
     done a lesson in it, so finishing the text app exports just the text app. */
  P.started = function (ch, name, S) {
    return ch.lessons.some(function (L) { return L.file === name && S.done[L.id]; });
  };
  P.exportFiles = function (ch, S) {
    var out = [], sample = [], web = false;
    ch.project.files.forEach(function (f) {
      if (f.optional && !P.started(ch, f.name, S)) return;
      if (f.optional) web = true;
      var b = P.buildFile(ch, f.name, Infinity, S);
      out.push({ name: f.name, text: b.text });
      sample = sample.concat(b.sample);
    });
    var readme = ch.project.readme;
    if (web && ch.project.readmeWeb) readme = readme.replace("## Make it yours", ch.project.readmeWeb + "## Make it yours");
    out.unshift({ name: "README.md", text: readme });
    if (web) (ch.project.static || []).forEach(function (f) { out.push({ name: f.name, text: f.text }); });
    out.push({ name: ".gitignore", text: ch.project.gitignore });
    return { files: out, sample: sample };
  };

  /* ---------- a small zip writer (no compression) ---------- */
  var CRC = null;
  function crc32(bytes) {
    if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    var x = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) x = CRC[(x ^ bytes[i]) & 0xFF] ^ (x >>> 8);
    return (x ^ 0xFFFFFFFF) >>> 0;
  }
  P.zip = function (entries, when) {
    var enc = new TextEncoder(), d = when || new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var date = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var chunks = [], central = [], offset = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    entries.forEach(function (e) {
      var name = enc.encode(e.name), data = enc.encode(e.text), crc = crc32(data);
      var head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(time), u16(date), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      chunks.push(new Uint8Array(head), name, data);
      central.push([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(time), u16(date), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)), name);
      offset += head.length + name.length + data.length;
    });
    var cdStart = offset, cdSize = 0;
    for (var i = 0; i < central.length; i += 2) {
      var h = new Uint8Array(central[i]); chunks.push(h, central[i + 1]); cdSize += h.length + central[i + 1].length;
    }
    chunks.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(cdSize), u32(cdStart), u16(0))));
    return new Blob(chunks, { type: "application/zip" });
  };

  window.Project = P;
})();
