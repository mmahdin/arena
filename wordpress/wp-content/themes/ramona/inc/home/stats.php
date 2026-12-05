<?php
/*
  Achievements: the three existing figures. data-count drives a one-time count-up;
  the markup already contains the final value so it reads correctly without JS.
*/
$stats = array(
  array('value' => 200,  'text' => '۲۰۰',  'label' => 'خانواده میزبان'),
  array('value' => 1170, 'text' => '۱۱۷۰', 'label' => 'کودک پذیرفته‌شده در خانواده'),
  array('value' => 3600, 'text' => '۳۶۰۰', 'label' => 'ساعت مشاوره تخصصی'),
);
?>
<section class="rh-stats" aria-labelledby="rh-stats-title">
  <div class="rh-wrap rh-stats__grid">
    <?php ramona_section_head('دستاورد رامونا', '', 'rh-stats-title'); ?>
    <?php foreach ($stats as $stat) : ?>
      <div class="rh-stat" data-reveal>
        <span class="rh-stat__num" data-count="<?php echo (int) $stat['value']; ?>"><?php echo esc_html($stat['text']); ?></span>
        <span class="rh-stat__label"><?php echo esc_html($stat['label']); ?></span>
      </div>
    <?php endforeach; ?>
  </div>
</section>
