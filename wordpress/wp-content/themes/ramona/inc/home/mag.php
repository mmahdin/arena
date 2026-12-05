<?php
/*
  Magazine: latest 4 posts of the "articles" category (same source as before),
  fetched with a dedicated WP_Query so the main query is never altered.
  First post is featured; the others are a compact list.
*/
$links = ramona_home_links();
$mag = new WP_Query(array(
  'posts_per_page'      => 4,
  'category_name'       => 'articles',
  'ignore_sticky_posts' => true,
  'no_found_rows'       => true,
));

if (!$mag->have_posts()) {
  wp_reset_postdata();
  return;
}

$featured = null;
$others = array();
while ($mag->have_posts()) {
  $mag->the_post();
  $item = array(
    'id'     => get_the_ID(),
    'url'    => get_permalink(),
    'title'  => get_the_title(),
    'date'   => get_the_date('j F Y'),
    'iso'    => get_the_date('c'),
    'author' => get_the_author_meta('display_name'),
    'text'   => wp_trim_words(wp_strip_all_tags(get_the_excerpt()), 30, '…'),
  );
  if ($featured === null) {
    $featured = $item;
  } else {
    $others[] = $item;
  }
}
wp_reset_postdata();

/** Post thumbnail, or a quiet branded placeholder. */
$thumb = function ($id, $size) {
  if (has_post_thumbnail($id)) {
    return get_the_post_thumbnail($id, $size, array('loading' => 'lazy', 'decoding' => 'async', 'alt' => ''));
  }
  return '<span class="rh-thumb-fallback"><img src="' . ramona_asset('images/logo-without-text.png') . '" width="40" height="53" alt="" loading="lazy"></span>';
};
?>
<section class="rh-mag" aria-labelledby="rh-mag-title">
  <div class="rh-wrap">
    <div class="rh-head rh-head--row">
      <h2 class="rh-h2" id="rh-mag-title">مجله رامونا</h2>
      <a class="rh-more" href="<?php echo esc_url($links['articles']); ?>">همه مقاله‌ها <?php echo ramona_icon('arrow', 20); ?></a>
    </div>

    <div class="rh-mag__grid">
      <article class="rh-feature" data-reveal>
        <a class="rh-feature__media" href="<?php echo esc_url($featured['url']); ?>" tabindex="-1" aria-hidden="true">
          <?php echo $thumb($featured['id'], 'large'); ?>
        </a>
        <time class="rh-meta" datetime="<?php echo esc_attr($featured['iso']); ?>"><?php echo esc_html($featured['date']); ?></time>
        <h3 class="rh-feature__title"><a href="<?php echo esc_url($featured['url']); ?>"><?php echo esc_html($featured['title']); ?></a></h3>
        <?php if ($featured['text'] !== '') : ?>
          <p class="rh-feature__text"><?php echo esc_html($featured['text']); ?></p>
        <?php endif; ?>
        <a class="rh-more" href="<?php echo esc_url($featured['url']); ?>">خواندن مقاله <?php echo ramona_icon('arrow', 20); ?></a>
      </article>

      <?php if ($others) : ?>
        <div class="rh-list">
          <?php foreach ($others as $item) : ?>
            <article class="rh-row" data-reveal>
              <a class="rh-row__media" href="<?php echo esc_url($item['url']); ?>" tabindex="-1" aria-hidden="true">
                <?php echo $thumb($item['id'], 'medium'); ?>
              </a>
              <div class="rh-row__body">
                <p class="rh-meta">
                  <time datetime="<?php echo esc_attr($item['iso']); ?>"><?php echo esc_html($item['date']); ?></time>
                  <?php if ($item['author'] !== '') : ?><span aria-hidden="true">·</span> <span><?php echo esc_html($item['author']); ?></span><?php endif; ?>
                </p>
                <h3 class="rh-row__title"><a href="<?php echo esc_url($item['url']); ?>"><?php echo esc_html($item['title']); ?></a></h3>
              </div>
            </article>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
  </div>
</section>
