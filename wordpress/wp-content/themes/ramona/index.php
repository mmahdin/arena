<?php get_header(); ?>
<main>
  <section class="hero-carousel">
    <?php get_template_part('inc/content', 'intro') ?>
    <?php get_template_part('inc/content', 'hope') ?>
    <?php get_template_part('inc/content', 'guide') ?>
  </section>
  <?php get_template_part('inc/content', 'services') ?>
  <?php get_template_part('inc/content', 'achievement') ?>
  <?php get_template_part('inc/content', 'vision') ?>
  <?php get_template_part('inc/content', 'mag') ?>
</main>
<?php get_footer(); ?>