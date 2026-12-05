<?php
/*
  Support / donation call to action: existing copy, existing destination and the three
  existing charity figures ("k" is written as "هزار" for Persian readers; the plus sign is isolated so it stays beside its digits in RTL).
*/
$links = ramona_home_links();
$figures = array(
  array('num' => '+۵', 'unit' => 'هزار', 'label' => 'خانواده بهره‌مند'),
  array('num' => '+۲۵۰', 'unit' => '',   'label' => 'شریک خیریه'),
  array('num' => '+۲', 'unit' => 'هزار', 'label' => 'پروژه خیریه'),
);
?>
<section class="rh-support" aria-labelledby="rh-support-title">
  <div class="rh-wrap">
    <div class="rh-support__panel" data-reveal>
      <svg class="rh-support__ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" stroke-width="2"/>
        <circle cx="100" cy="100" r="64" fill="none" stroke="currentColor" stroke-width="2"/>
      </svg>
      <div class="rh-support__copy">
        <h2 class="rh-h2" id="rh-support-title">هر دست شما، نور امیدی برای زندگی‌ها</h2>
        <p class="rh-support__text">با اهدا کمک‌های مالی خود، به افرادی که به یاری شما نیاز دارند، زندگی‌ای بهتر ببخشید.</p>
        <ul class="rh-support__points">
          <li><?php echo ramona_icon('check', 18); ?> حمایت از کودکان بی‌سرپرست</li>
          <li><?php echo ramona_icon('check', 18); ?> فراهم کردن فرصت‌های آموزشی و تحصیلی</li>
        </ul>
        <a class="rh-btn rh-btn--support" href="<?php echo esc_url($links['support']); ?>" target="_blank" rel="noopener">حمایت می‌کنم</a>
      </div>
      <dl class="rh-support__figures">
        <?php foreach ($figures as $figure) : ?>
          <div class="rh-figure">
            <dt class="rh-figure__label"><?php echo esc_html($figure['label']); ?></dt>
            <dd class="rh-figure__num"><bdi dir="ltr"><?php echo esc_html($figure['num']); ?></bdi><?php echo $figure['unit'] !== '' ? ' ' . esc_html($figure['unit']) : ''; ?></dd>
          </div>
        <?php endforeach; ?>
      </dl>
    </div>
  </div>
</section>
