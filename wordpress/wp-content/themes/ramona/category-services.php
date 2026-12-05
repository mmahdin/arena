<?php get_header() ?>
<main class="archive-main margin-t-50 margin-b-50">
  <section class="archive-top-section container-fluid">
    <div class="container">
      <?php get_template_part('inc/top', 'access', array('section' => 'archive', 'space' => 'pad-b-30')); ?>
      <div class="archive-services-wrapper gap-20 pad-t-50">
        <?php while (have_posts()) : the_post(); ?>
          <div class="service-box">
            <div class="service-image align-center">
              <figure>
                <a class="display-block responsive-img" href="<?php the_permalink(); ?>">
                  <?php the_post_thumbnail('large'); ?>
                </a>
              </figure>
            </div>
            <div class="service-text">
              <div class="service-text-title">
                <?php the_title() ?>
              </div>
              <div class="service-text-excerpt">
                <?php the_excerpt() ?>
              </div>
              <div class="margin-t-20">
                <a class="button button-link" href="<?php the_permalink(); ?>">
                  <span><?php echo get_post_meta($post->ID, 'button', true) ?></span>
                  <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/chevron-left.svg'); ?>" alt="chevron left icon">
                </a>
              </div>
            </div>
          </div>
        <?php endwhile; ?>
      </div>
    </div>
  </section>
</main>
<?php get_footer() ?>