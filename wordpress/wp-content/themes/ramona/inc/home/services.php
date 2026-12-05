<?php
/*
  Services: the three existing services, in their existing order, with their existing
  destinations. Each panel is a single link (stretched), so there is one focus stop per service.
  The host-plan description merges the former "guide" section copy to avoid repetition.
*/
$links = ramona_home_links();

$services = array(
  array(
    'kicker' => 'سرپرستی موقت کودکان در انتظار حمایت',
    'title' => 'اجرای فرآیند طرح میزبان',
    'text'  => 'با مشارکت در طرح میزبان به کودکان نیازمند حمایت و محبت، فرصتی برای تجربه حضور در خانواده ایمن بدهید.',
    'cta'   => 'درخواست میزبانی',
    'url'   => $links['hosting'],
    'image' => 'images/home/host-home.jpg',
    'w'     => 1000, 'h' => 667,
    'alt'   => 'گوشه‌ای گرم و امن از اتاق کودک در یک خانه (تصویر تزئینی)',
    'pos'   => '72% 50%',
  ),
  array(
    'kicker' => '',
    'title' => 'تسهیل فرآیند فرزندخواندگی',
    'text'  => 'با مشاوره رامونا می‌توانید در کمترین زمان کودک خود را در آغوش بگیرید.',
    'cta'   => 'درخواست فرزندپذیری',
    'url'   => $links['adoption'],
    'image' => 'images/home/adoption-door.jpg',
    'w'     => 1000, 'h' => 1500,
    'alt'   => 'پدر و کودک دست‌در‌دست به‌سمت در ورودی یک خانه (تصویر تزئینی)',
    'pos'   => '50% 40%',
  ),
  array(
    'kicker' => '',
    'title' => 'مشاوره آنلاین فرزندپذیری',
    'text'  => 'رامونا برای مشاوره تخصصی مسائل خانوادگی و حقوقی همراه شماست.',
    'cta'   => 'درخواست مشاوره',
    'url'   => $links['consult'],
    'image' => 'images/home/consult-talk.jpg',
    'w'     => 1000, 'h' => 667,
    'alt'   => 'مشاور در گفت‌وگو با یک زوج (تصویر تزئینی)',
    'pos'   => '56% 50%',
  ),
);
?>
<section class="rh-services" id="services" aria-labelledby="rh-services-title">
  <div class="rh-wrap">
    <?php ramona_section_head('خدمات ما', '', 'rh-services-title'); ?>
    <div class="rh-panels">
      <?php foreach ($services as $service) : ?>
        <article class="rh-service" data-reveal>
          <img
            class="rh-service__img"
            src="<?php echo ramona_asset($service['image']); ?>"
            width="<?php echo (int) $service['w']; ?>" height="<?php echo (int) $service['h']; ?>"
            alt="<?php echo esc_attr($service['alt']); ?>"
            style="object-position:<?php echo esc_attr($service['pos']); ?>"
            loading="lazy" decoding="async">
          <div class="rh-service__body">
            <?php if ($service['kicker'] !== '') : ?>
              <span class="rh-service__kicker"><?php echo esc_html($service['kicker']); ?></span>
            <?php endif; ?>
            <h3 class="rh-service__title"><?php echo esc_html($service['title']); ?></h3>
            <p class="rh-service__text"><?php echo esc_html($service['text']); ?></p>
            <a class="rh-service__cta" href="<?php echo esc_url($service['url']); ?>">
              <?php echo esc_html($service['cta']); ?> <?php echo ramona_icon('arrow', 20); ?>
            </a>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>
