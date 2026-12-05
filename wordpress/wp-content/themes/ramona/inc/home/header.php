<?php
/*
  Homepage header.
  - One <nav> element serves desktop and mobile (it becomes a drawer on small screens),
    so menu markup and IDs are never duplicated.
  - The menu is still managed from WordPress (theme location "primary").
*/
$links = ramona_home_links();
?>
<a class="rh-skip" href="#rh-main">پرش به محتوای اصلی</a>
<header class="rh-header" id="rh-header">
  <div class="rh-wrap rh-header__bar">
    <a class="rh-logo" href="<?php echo esc_url(home_url('/')); ?>" aria-label="رامونا، صفحه اصلی">
      <img src="<?php echo ramona_asset('images/logo.png'); ?>" width="136" height="67" alt="رامونا">
    </a>

    <div class="rh-panel" id="rh-panel">
      <form class="rh-search" role="search" action="<?php echo esc_url(home_url('/')); ?>">
        <label class="screen-reader-text" for="rh-search-input">جستجو</label>
        <input type="search" name="s" id="rh-search-input" autocomplete="off" placeholder="جستجو در رامونا">
        <button type="submit" aria-label="جستجو"><?php echo ramona_icon('search', 20); ?></button>
      </form>

      <nav class="rh-nav" aria-label="منوی اصلی">
        <?php
        wp_nav_menu(array(
          'theme_location' => 'primary',
          'menu_class'     => 'rh-menu',
          'container'      => false,
          'fallback_cb'    => false,
        ));
        ?>
      </nav>

    </div>

    <div class="rh-header__actions">
      <a class="rh-btn rh-btn--support rh-btn--sm rh-header__cta" href="<?php echo esc_url($links['support']); ?>" target="_blank" rel="noopener">حمایت می‌کنم</a>
      <button class="rh-burger" type="button" aria-expanded="false" aria-controls="rh-panel" aria-label="باز کردن منو">
        <span class="rh-burger__open"><?php echo ramona_icon('menu', 24); ?></span>
        <span class="rh-burger__close"><?php echo ramona_icon('close', 24); ?></span>
      </button>
    </div>
  </div>
</header>
