---
layout: default
title: Contact
permalink: /contact/
nav: about
---
<section class="section wrap library">
  <h1>{{ page.title }}</h1>
  <p class="desc">Email <a href="mailto:{{ site.email }}">{{ site.email }}</a> or use the form below.</p>
  <form class="contact-form" accept-charset="UTF-8" action="https://formspree.io/xvowjeoz" method="POST">
    <label>Name <input type="text" name="name" autocomplete="name"></label>
    <label>Email <input type="email" name="email" autocomplete="email"></label>
    <label>Topic
      <select name="Topic">
        <option>Research</option>
        <option>Supervision</option>
        <option>Other</option>
      </select>
    </label>
    <label>Subject <input type="text" name="subject"></label>
    <label>Message <textarea name="body" rows="8"></textarea></label>
    <button class="more" type="submit">Send message</button>
  </form>
</section>
