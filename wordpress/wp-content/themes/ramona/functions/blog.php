<?php

function ramona_register_blog_rewrite_rules()
{
  add_rewrite_rule('^blog/?$', 'index.php?category_name=mag&ramona_blog=1', 'top');
  add_rewrite_rule('^blog/page/([0-9]+)/?$', 'index.php?category_name=mag&ramona_blog=1&paged=$matches[1]', 'top');
}
add_action('init', 'ramona_register_blog_rewrite_rules');

function ramona_register_blog_query_var($query_vars)
{
  $query_vars[] = 'ramona_blog';

  return $query_vars;
}
add_filter('query_vars', 'ramona_register_blog_query_var');

function ramona_maybe_flush_blog_rewrite_rules()
{
  $rewrite_version = '1';

  if (get_option('ramona_blog_rewrite_version') === $rewrite_version) {
    return;
  }

  flush_rewrite_rules(false);
  update_option('ramona_blog_rewrite_version', $rewrite_version);
}
add_action('init', 'ramona_maybe_flush_blog_rewrite_rules', 20);

function ramona_is_blog_home()
{
  return (bool) get_query_var('ramona_blog');
}

function ramona_get_blog_url()
{
  $paged = max(1, (int) get_query_var('paged'));
  $path = $paged > 1 ? sprintf('/blog/page/%d/', $paged) : '/blog/';

  return home_url($path);
}

function ramona_keep_blog_home_url($redirect_url)
{
  if (!ramona_is_blog_home()) {
    return $redirect_url;
  }

  $request_path = wp_parse_url(wp_unslash($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
  $blog_path = wp_parse_url(ramona_get_blog_url(), PHP_URL_PATH);

  if ($request_path !== $blog_path && untrailingslashit($request_path) === untrailingslashit($blog_path)) {
    return ramona_get_blog_url();
  }

  return false;
}
add_filter('redirect_canonical', 'ramona_keep_blog_home_url');

function ramona_redirect_mag_category()
{
  if (!is_category('mag') || ramona_is_blog_home()) {
    return;
  }

  wp_safe_redirect(ramona_get_blog_url(), 301);
  exit;
}
add_action('template_redirect', 'ramona_redirect_mag_category');

function ramona_blog_canonical_url($canonical_url)
{
  if (ramona_is_blog_home()) {
    return ramona_get_blog_url();
  }

  return $canonical_url;
}
add_filter('rank_math/frontend/canonical', 'ramona_blog_canonical_url');
