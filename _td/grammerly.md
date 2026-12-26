---
title: Grammarly
permalink: /grammerly
layout: post
---

<script src="https://unpkg.com/@grammarly/editor-sdk@2.5.5/lib/index.iife.js?clientId=client_AMv8Ek2YNBrCaW2gfCXEa5" integrity="sha384-mpjoBc5JbkTNhWkUZIR5nfW9XdUNOlZYQADDlhXoZ3yrfUyEbTpAlzIJooVIuy1H" crossorigin="anonymous"> </script>

<!--
    Need OAuth tokens to support autocomplete (as only a pro feature)
<grammarly-editor-plugin config.autocomplete="on" >
-->
<grammarly-editor-plugin config.activation="immediate">
<div class="mb-3">
    <textarea class="form-control" id="grammarlyinput" rows="10">Try some poorly written text. Their dog is blue</textarea>
</div>
</grammarly-editor-plugin>
