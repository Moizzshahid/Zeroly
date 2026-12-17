<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
<xsl:output method="html" encoding="UTF-8" doctype-system="about:legacy-compat"/>
<xsl:template match="/rss/channel">
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title><xsl:value-of select="title"/></title>
<style>
body{margin:0;background:#0d0e10;color:#ececee;font:16px/1.55 system-ui,-apple-system,'Segoe UI',sans-serif}
main{max-width:760px;margin:0 auto;padding:56px 24px 80px}
.tag{display:inline-block;padding:4px 12px;border:1px solid #32353c;border-radius:999px;color:#b8f03a;font-size:13px}
h1{font-size:clamp(34px,6vw,52px);letter-spacing:-.04em;line-height:1.05;margin:18px 0 10px}
p{color:#8c9099;margin:0 0 14px}
.box{margin:26px 0 34px;padding:18px 20px;border:1px solid #2a2d33;border-radius:14px;background:#131418;color:#c9cbd1}
.box code{display:block;margin-top:8px;padding:10px 12px;border-radius:8px;background:#0d0e10;color:#ececee;word-break:break-all;font-size:14px}
a{color:#ececee}
ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
li{padding:18px 20px;border:1px solid #2a2d33;border-radius:14px;background:#131418}
li h2{font-size:18px;margin:0 0 6px;letter-spacing:-.02em}
li h2 a{text-decoration:none}li h2 a:hover{text-decoration:underline}
li p{margin:0 0 6px;color:#b6b9c0}
time{color:#6d717a;font-size:13px}
</style></head><body><main>
<span class="tag">RSS feed</span>
<h1><xsl:value-of select="title"/></h1>
<p>Real plan changes and offers on AI and developer tools, as they happen.</p>
<div class="box"><strong>This page is a feed, made for feed readers.</strong> Copy this address into Feedly, Inoreader or any RSS app to get new items automatically:
<code><xsl:value-of select="link"/>/feed.xml</code></div>
<ul>
<xsl:for-each select="item">
<li><h2><a href="{link}"><xsl:value-of select="title"/></a></h2>
<p><xsl:value-of select="description"/></p>
<time><xsl:value-of select="pubDate"/></time></li>
</xsl:for-each>
</ul>
<p style="margin-top:28px"><a href="{link}">Back to Zeroly</a></p>
</main></body></html>
</xsl:template>
</xsl:stylesheet>
