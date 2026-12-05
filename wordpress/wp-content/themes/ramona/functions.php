<?php
require_once(get_template_directory() . '/functions/cleanup.php');
require_once(get_template_directory() . '/functions/enqueue-scripts.php');
require_once(get_template_directory() . '/functions/theme-support.php');
require_once(get_template_directory() . '/functions/common.php');
require_once(get_template_directory() . '/functions/image-size.php');
// require_once(get_template_directory() . '/functions/custom-field.php');
require_once(get_template_directory() . '/functions/page-navi.php');
// require_once(get_template_directory() . '/functions/custom-post-type.php');
require_once(get_template_directory() . '/functions/comments.php');
require_once(get_template_directory() . '/functions/views.php');
require_once(get_template_directory() . '/functions/widget-areas.php');
require_once(get_template_directory() . '/functions/setting.php');
require_once(get_template_directory() . '/functions/blog.php');
require_once(get_template_directory() . '/functions/home.php');


function tg_exclude_pages_from_search_results($query)
{
  if ($query->is_main_query() && $query->is_search() && !is_admin()) {
    $query->set('post_type', array('post', 'workshops'));
  }
}
add_action('pre_get_posts', 'tg_exclude_pages_from_search_results');

function webjame_targeted_link_rel($rel_values)
{
  return '';
}

add_filter('wp_targeted_link_rel', 'webjame_targeted_link_rel', 999);
