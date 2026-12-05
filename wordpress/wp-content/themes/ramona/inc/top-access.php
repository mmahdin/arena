<?php $args['section'] = $args['section'] ?? null; ?>
<?php $args['space'] = $args['space'] ?? null; ?>
<div class="<?php echo $args['section'] ? $args['section'] : ''; ?>-top-access flex space-between <?php echo $args['space'] ? $args['space'] : ''; ?>">
  <div class="breadcrumbs">
    <?php if (function_exists('rank_math_the_breadcrumbs')) rank_math_the_breadcrumbs(); ?>
  </div>
  <div class="go-back flex mobile-hide">
    <span>
      بازگشت
    </span>
    <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/chevron-left.svg'); ?>" alt="chevron left icon">
  </div>
</div>