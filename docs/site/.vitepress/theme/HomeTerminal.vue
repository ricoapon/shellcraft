<template>
  <section class="language-window" aria-label="A taste of Shellcraft">
    <div class="window-heading"><span>YOUR FIRST TOOL</span><span>investigate.sc</span></div>
    <div class="window-content">
      <pre><span class="comment"># Values stay structured. Tools stay small.</span>
<span class="keyword">let</span> note = <span class="string">"release=r42"</span>
<span class="keyword">let</span> releases = (match <span class="string">"release=(r[0-9]+)"</span> $note 1)
<span class="keyword">for</span> release <span class="keyword">in</span> $releases {
  echo $release
}</pre>
      <div class="window-output">
        <span class="output-label">RESULT</span><code>r42</code>
        <p>One language in the terminal and your scripts.<br />No translation required.</p>
      </div>
    </div>
  </section>
</template>
