<?php
function ramona_page_navi()
{
    global $wp_query;
    if (wp_is_mobile()) {
        $mid_size = 1;
    } else {
        $mid_size = 5;
    }
    $big = 999999999; // This needs to be an unlikely integer
    $paginate_links = paginate_links(array(
        'base' => str_replace($big, '%#%', html_entity_decode(get_pagenum_link($big))),
        'current' => max(1, get_query_var('paged')),
        'total' => $wp_query->max_num_pages,
        'mid_size' => $mid_size,
        'prev_next' => true,
        'prev_text' => __('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style="transform: rotate(180deg)">
<path d="M16.4852 6.34317L15.071 4.92896L8 12L15.0711 19.0711L16.4853 17.6569L10.8284 12L16.4852 6.34317Z" fill="#6B7280"/>
</svg>', 'ramona'),
        'next_text' => __('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
<path d="M16.4852 6.34317L15.071 4.92896L8 12L15.0711 19.0711L16.4853 17.6569L10.8284 12L16.4852 6.34317Z" fill="#6B7280"/>
</svg>', 'ramona'),
        'type' => 'list',
    ));
    $paginate_links = str_replace("<ul class='page-numbers'>", "<ul class='pagination'>", $paginate_links);
    $paginate_links = str_replace('<li><span class="page-numbers dots">', "<li><a href='#'>", $paginate_links);
    $paginate_links = str_replace("<li><span class='page-numbers current'>", "<li class='current'>", $paginate_links);
    $paginate_links = str_replace('</span>', '</a>', $paginate_links);
    $paginate_links = str_replace("<li><a href='#'>&hellip;</a></li>", "<li><span class='dots'>&hellip;</span></li>", $paginate_links);
    $paginate_links = preg_replace('/\s*page-numbers/', '', $paginate_links);
    // Display the pagination if more than one page is found.
    if ($paginate_links) {
        echo '<div class="page-navigation">';
        echo $paginate_links;
        echo '</div>';
    }
}
