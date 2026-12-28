<?php
namespace OmekaTheme\Helper;

use Laminas\View\Helper\AbstractHelper;
use Omeka\Api\Exception\ExceptionInterface as ApiException;
use Omeka\Api\Representation\ItemRepresentation;

/**
 * Turns the site's own navigation into color-coded sections.
 */
class SplintersTheme extends AbstractHelper
{
    const COLORS = ['#DB1F37', '#6A2BD9', '#12B886', '#FFD21F', '#FF7A1F', '#2440F0', '#C91F86', '#0BB5C9'];
    const INK = '#14121F';
    const PAPER = '#FFFFFF';
    const HERO_ITEMS = '642,631';
    const SECTION_ITEMS = '637,617,,621,188,325,,';

    protected $sections;

    public function __invoke()
    {
        return $this;
    }

    /**
     * Get the menu sections.
     *
     * On the Splinters site every other page is under "Home" in the navigation, so
     * the links under the home page count as sections too.
     */
    public function sections()
    {
        if (null !== $this->sections) {
            return $this->sections;
        }
        $view = $this->getView();
        $site = $view->currentSite();
        if (!$site) {
            return $this->sections = [];
        }
        $nav = $site->publicNav();
        $menu = $nav->menu();
        $accepted = function ($pages) use ($menu) {
            $kept = [];
            foreach ($pages as $page) {
                // Links to deleted or private pages have no address.
                if ($page->getHref() && $menu->accept($page, false)) {
                    $kept[] = $page;
                }
            }
            return $kept;
        };

        // The site title already links to the home page, so list the links under
        // the home page in its place.
        $homepage = $site->homepage();
        $homeUrl = $homepage ? $homepage->siteUrl() : $site->siteUrl();
        $top = [];
        foreach ($accepted($nav->getContainer()->getPages()) as $page) {
            if ($page->getHref() === $homeUrl) {
                array_push($top, ...$accepted($page->getPages()));
            } else {
                $top[] = $page;
            }
        }

        $itemIds = $this->ids($view->themeSetting('section_items', self::SECTION_ITEMS));
        $this->sections = [];
        foreach ($top as $i => $page) {
            $color = $this->color($i);
            $this->sections[] = [
                'label' => $page->getLabel(),
                'href' => $page->getHref(),
                'target' => $page->getTarget(),
                'active' => $page->isActive(true),
                'current' => $page->isActive(false),
                'color' => $color,
                'ink' => $this->ink($color),
                'item' => $this->item($itemIds[$i] ?? null),
                'children' => $this->children($page, $accepted),
            ];
        }
        return $this->sections;
    }

    protected function children($page, callable $accepted)
    {
        $children = [];
        foreach ($accepted($page->getPages()) as $child) {
            $children[] = [
                'label' => $child->getLabel(),
                'href' => $child->getHref(),
                'target' => $child->getTarget(),
                'active' => $child->isActive(true),
                'current' => $child->isActive(false),
                'children' => $this->children($child, $accepted),
            ];
        }
        return $children;
    }

    /**
     * Get the section that the current page belongs to.
     */
    public function currentSection()
    {
        foreach ($this->sections() as $section) {
            if ($section['active']) {
                return $section;
            }
        }
        return null;
    }

    /**
     * Get the links to show as tabs under the title of the current page: the
     * pages below it, or the pages beside it when it has none.
     */
    public function tabs()
    {
        $section = $this->currentSection();
        if (!$section) {
            return [];
        }
        $links = $section;
        while (!$links['current']) {
            $next = null;
            foreach ($links['children'] as $child) {
                if ($child['active']) {
                    $next = $child;
                    break;
                }
            }
            if (!$next) {
                return [];
            }
            if (!$next['children']) {
                return $links['children'];
            }
            $links = $next;
        }
        return $links['children'];
    }

    /**
     * Get the items chosen for the home page.
     */
    public function heroItems()
    {
        $ids = $this->ids($this->getView()->themeSetting('hero_items', self::HERO_ITEMS));
        return array_values(array_filter(array_map([$this, 'item'], array_slice($ids, 0, 2))));
    }

    /**
     * Get an item's large picture, or null if it has none.
     */
    public function picture(?ItemRepresentation $item)
    {
        return $item ? $item->thumbnailDisplayUrl('large') : null;
    }

    /**
     * Get the CSS custom properties for a section's colors.
     */
    public function style(?array $section)
    {
        $color = $section ? $section['color'] : $this->color(5);
        return sprintf('--section: %s; --section-ink: %s', $color, $this->ink($color));
    }

    /**
     * Show Flickr pictures as plain linked images. Flickr's script otherwise
     * covers each one with its own buttons.
     */
    public function plainFlickr($html)
    {
        $html = preg_replace('#<script[^>]+embedr\.flickr\.com[^>]*>\s*</script>#i', '', (string) $html);
        return str_replace(' data-flickr-embed="true"', '', $html);
    }

    /**
     * Remove a page's own title heading, since the theme shows the title above.
     */
    public function withoutTitle($html, $title)
    {
        $plain = function ($text) {
            $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            return mb_strtolower(trim(preg_replace('/[\s\x{00A0}]+/u', ' ', $text)));
        };
        return preg_replace_callback(
            '#<h([12])\b[^>]*>(.*?)</h\1>#is',
            function ($match) use ($plain, $title) {
                return $plain($match[2]) === $plain($title) ? '' : $match[0];
            },
            (string) $html,
            1
        );
    }

    /**
     * Show the title of a page that has no layout of its own in this theme (search,
     * browse and module pages) in the same colored band as every other page.
     *
     * @param string $html
     * @param string $fallback Title to use when the page doesn't start with one
     */
    public function withBand($html, $fallback)
    {
        if (preg_match('/^\s*<(div|section) class="(band|hero)"/', $html)) {
            return $html;
        }
        $title = $fallback;
        if (preg_match('#^\s*<h([12])\b[^>]*>(.*?)</h\1>#is', $html, $match)) {
            $title = html_entity_decode(trim(strip_tags($match[2])), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            $html = substr($html, strlen($match[0]));
        }
        return $this->getView()->partial('common/splinters-band', ['title' => $title])
            . '<div class="wrap page-body">' . $html . '</div>';
    }

    protected function color($index)
    {
        $index %= count(self::COLORS);
        $color = trim((string) $this->getView()->themeSetting('section_color_' . ($index + 1), ''));
        return preg_match('/^#[0-9a-f]{6}$/i', $color) ? $color : self::COLORS[$index];
    }

    /**
     * Get black or white, whichever has the higher contrast with a color.
     */
    protected function ink($color)
    {
        $onColor = $this->luminance($color);
        $dark = ($onColor + 0.05) / ($this->luminance(self::INK) + 0.05);
        $light = 1.05 / ($onColor + 0.05);
        return $dark > $light ? self::INK : self::PAPER;
    }

    protected function luminance($color)
    {
        $channels = array_map(function ($hex) {
            $value = hexdec($hex) / 255;
            return $value <= 0.04045 ? $value / 12.92 : (($value + 0.055) / 1.055) ** 2.4;
        }, str_split(substr($color, 1), 2));
        return 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];
    }

    protected function ids($setting)
    {
        return array_map(function ($id) {
            return ctype_digit(trim($id)) ? (int) $id : null;
        }, explode(',', (string) $setting));
    }

    protected function item($id)
    {
        if (!$id) {
            return null;
        }
        try {
            return $this->getView()->api()->read('items', $id)->getContent();
        } catch (ApiException $e) {
            return null; // Deleted or private.
        }
    }
}
