<?php
if (!function_exists('ramona_sidebar_widgets')) :
	function ramona_sidebar_widgets()
	{
		register_sidebar(array(
			'name' => __('ابزارک اصلی', 'ramona'),
			'id' => 'sidebar-main',
			'before_widget' => '',
			'after_widget' => '',
			'before_title'  => '<div class="section-heading"><span>',
			'after_title'   => '</span></div>',
		));
	}

	add_action('widgets_init', 'ramona_sidebar_widgets');
endif;
