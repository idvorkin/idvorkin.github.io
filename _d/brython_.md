---
layout: post
title: A playground for brython and pystory
use_slow_libraries: 1
permalink: /brython
---

This page is built with [brython](https://brython.info/gallery/gallery_en.html), a python running in browser via WASM. This is my playground to try interesting things with brython.

## Page is Broken -- not worth investigating till later

<script src="https://cdn.jsdelivr.net/npm/brython@3.15.1/brython.min.js" integrity="sha384-RsR8PQlNIxZny7AFRdiKPBTGhErbXeaeWXfQy5+dC4cVMtIvSv89ipksvZ+d39uA" crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/brython@3.15.1/brython_stdlib.js" integrity="sha384-iWLTTMJgZJ9FhPlNIsNjgvrazcecrk26K58cB4EpS9085j1rTSJxeNodiI1UbE05" crossorigin="anonymous"></script>

<script>
    window.addEventListener('load', (_) => brython() )
</script>
<link rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.3.1/styles/default.min.css" integrity="sha384-bVi32MzPMHhQQoX43XwbzyE2I2YlQETXzSzS0rnURpcv/pkxtPnZ8QpbAN9AzEu5" crossorigin="anonymous">
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.3.1/highlight.min.js" integrity="sha384-zDX/4RkDnpVxZkjJjxdzDsT1Kk2XThh7u47fXdgZ1W8AMjb//F4ZK4G4y7oNVHM1" crossorigin="anonymous"></script>

<script type="text/python" src='pysrc/hello.py'>
</script>

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Brython DOM Manipulation](#brython-dom-manipulation)
    - [Steve's jungle and Bar](#steves-jungle-and-bar)
- [Source code](#source-code)
- [Python code](#python-code)
    - [Brython loader, and Python include](#brython-loader-and-python-include)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

### Brython DOM Manipulation

#### Steve's jungle and Bar

<div id="gamediv">
</div>

Render UX to:

<div id='bry-ux' class='border'>
</div>

Write to id=bry-out

<div id='bry-out' class='border'>
</div>

### Source code

For my tech friends, here's what the code looks like.

### Python code

The python code block is read at run time, from the python code.

<pre><code id="py-source-code" class="language-python">
    Replaced by python code
    </code></pre>

#### Brython loader, and Python include

<pre> <code class="language-html">&lt;script&gt;
    window.addEventListener('load', (_) => brython() )
&lt;/script&gt;

&lt;script type="text/python" src='pysrc/hello.py'&gt;&lt;/script&gt;</code> </pre>
