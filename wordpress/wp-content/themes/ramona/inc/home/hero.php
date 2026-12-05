<?php
/*
  Hero: promise + primary action on one side, a single warm photograph on the other.
  Copy is the existing homepage copy; the three supporting points are the existing
  hero points (free consultation, lifelong support, specialist webinars).
*/
$links = ramona_home_links();
?>
<section class="rh-hero" aria-labelledby="rh-hero-title">
  <div class="rh-wrap rh-hero__grid">
    <div class="rh-hero__copy">
      <p class="rh-eyebrow rh-rise" style="--d:0ms">موسسه رامونا، نگهبان عاقل</p>
      <h1 class="rh-hero__title rh-rise" style="--d:80ms" id="rh-hero-title">
        رامونا، مشاور و همراه شما <span class="rh-mark">در مسیر فرزندخواندگی</span>
      </h1>
      <p class="rh-lead rh-rise" style="--d:160ms">
        شما می‌توانید درباره همه دغدغه‌های خود برای فرزندخواندگی از مشاوره رایگان تیم حقوقی و روان‌شناسی رامونا کمک بگیرید.
      </p>
      <div class="rh-actions rh-rise" style="--d:240ms">
        <a class="rh-btn rh-btn--primary" href="<?php echo esc_url($links['adoption']); ?>">
          آغاز مسیر فرزندپذیری <?php echo ramona_icon('arrow', 20); ?>
        </a>
        <a class="rh-btn rh-btn--ghost" href="#services">خدمات ما</a>
      </div>
      <ul class="rh-checks rh-rise" style="--d:320ms">
        <li><?php echo ramona_icon('check', 18); ?> مشاوره رایگان فرزندخواندگی</li>
        <li><?php echo ramona_icon('check', 18); ?> همراهی مادام‌العمر با خانواده فرزندپذیر</li>
        <li><?php echo ramona_icon('check', 18); ?> برگزاری وبینارهای تخصصی فرزندپذیری</li>
      </ul>
    </div>

    <div class="rh-hero__media">
      <div class="rh-hero__frame">
        <img
          src="<?php echo ramona_asset('images/home/hero-family.jpg'); ?>"
          width="900" height="1350"
          alt="مادر و کودک در حال خواندن کتاب تصویری کنار پنجره‌ای رو به شهر (تصویر تزئینی)"
          fetchpriority="high" decoding="async">
      </div>
      <div class="rh-hero__badge">
        <img src="<?php echo ramona_asset('images/logo-without-text.png'); ?>" width="40" height="53" alt="" loading="lazy">
        <span>از سال ۱۳۹۸ در کنار<br>خانواده‌های فرزندپذیر</span>
      </div>
    </div>
  </div>
</section>
