<?php
/*
  Homepage footer. Contact details, the two footer menus (managed in WordPress),
  social links and the eNamad trust seal are all preserved.
  Social links that were placeholders ("http://#") are not rendered; the e-mail icon
  now points at the existing contact address.
*/
?>
<footer class="rh-footer">
  <div class="rh-wrap">
    <div class="rh-footer__grid">
      <div class="rh-footer__about">
        <a class="rh-logo" href="<?php echo esc_url(home_url('/')); ?>" aria-label="رامونا، صفحه اصلی">
          <img src="<?php echo ramona_asset('images/logo.png'); ?>" width="136" height="67" alt="رامونا" loading="lazy">
        </a>
        <ul class="rh-contact">
          <li>
            <?php echo ramona_icon('phone', 20); ?>
            <span class="rh-contact__label">شماره تماس</span>
            <a dir="ltr" href="tel:+982149275777">۰۲۱-۴۹۲۷۵۷۷۷</a>
          </li>
          <li>
            <?php echo ramona_icon('mail', 20); ?>
            <span class="rh-contact__label">ایمیل</span>
            <a href="mailto:pr@ramonafamily.ir">pr@ramonafamily.ir</a>
          </li>
          <li>
            <?php echo ramona_icon('pin', 20); ?>
            <span class="rh-contact__label">آدرس</span>
            <span>تهران، میدان آزادی، اتوبان لشگری، کارخانه نوآوری آزادی</span>
          </li>
        </ul>
      </div>

      <nav class="rh-footer__col" aria-label="خدمات">
        <h2 class="rh-footer__title">خدمات</h2>
        <?php wp_nav_menu(array('theme_location' => 'footer_services', 'menu_class' => 'rh-footer__menu', 'container' => false, 'fallback_cb' => false)); ?>
      </nav>

      <nav class="rh-footer__col" aria-label="کارگاه آموزشی">
        <h2 class="rh-footer__title">کارگاه آموزشی</h2>
        <?php wp_nav_menu(array('theme_location' => 'footer_duties', 'menu_class' => 'rh-footer__menu', 'container' => false, 'fallback_cb' => false)); ?>
      </nav>

      <div class="rh-footer__col rh-footer__social">
        <h2 class="rh-footer__title">همراه ما باشید</h2>
        <ul class="rh-social">
          <li><a href="https://www.instagram.com/ramonaafamily" target="_blank" rel="noopener noreferrer" aria-label="اینستاگرام رامونا"><?php echo ramona_icon('instagram', 22); ?></a></li>
          <li><a href="https://www.linkedin.com/company/ramona-family/" target="_blank" rel="noopener noreferrer" aria-label="لینکدین رامونا"><?php echo ramona_icon('linkedin', 22); ?></a></li>
          <li><a href="mailto:pr@ramonafamily.ir" aria-label="ایمیل به رامونا"><?php echo ramona_icon('mail', 22); ?></a></li>
        </ul>
        <a class="rh-enamad" referrerpolicy="origin" target="_blank" rel="noopener" href="https://trustseal.enamad.ir/?id=558168&Code=o0cGvSTXI3XafyfgGtZIMNlYvrvxKuE4">
          <img referrerpolicy="origin" src="<?php echo ramona_asset('images/enamad.png'); ?>" alt="نماد اعتماد الکترونیکی" height="88" width="88" loading="lazy" code="o0cGvSTXI3XafyfgGtZIMNlYvrvxKuE4">
        </a>
      </div>
    </div>

    <p class="rh-footer__legal">کلیه حقوق این سایت برای موسسه رامونا، نگهبان عاقل محفوظ بوده و بازنشر محتوا با ذکر منبع بلامانع است</p>
  </div>
</footer>
