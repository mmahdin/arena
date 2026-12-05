<?php
/*
  Vision: the four existing goals. Photos were replaced with a calm icon row so the
  page does not rely on unrelated stock imagery for future plans.
*/
$visions = array(
  array('icon' => 'clinic',   'label' => 'کلینیک روانشناسی'),
  array('icon' => 'culture',  'label' => 'ترویج فرهنگ فرزندپذیری'),
  array('icon' => 'school',   'label' => 'تأسیس آموزشگاه'),
  array('icon' => 'hospital', 'label' => 'احداث بیمارستان'),
);
?>
<section class="rh-vision" aria-labelledby="rh-vision-title">
  <div class="rh-wrap">
    <?php ramona_section_head('چشم‌انداز رامونا', '', 'rh-vision-title'); ?>
    <ul class="rh-vision__list">
      <?php foreach ($visions as $vision) : ?>
        <li class="rh-vision__item" data-reveal>
          <span class="rh-vision__icon"><?php echo ramona_icon($vision['icon'], 28); ?></span>
          <span class="rh-vision__label"><?php echo esc_html($vision['label']); ?></span>
        </li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>
