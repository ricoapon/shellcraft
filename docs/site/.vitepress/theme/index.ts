import DefaultTheme from 'vitepress/theme';
import { h } from 'vue';
import { useData } from 'vitepress';
import HomeTerminal from './HomeTerminal.vue';
import './style.css';

export default {
  extends: DefaultTheme,
  Layout() {
    const { site } = useData();
    return h(DefaultTheme.Layout, null, {
      'nav-bar-content-after': () =>
        h(
          'a',
          {
            class: 'play-link',
            href: site.value.base.replace(/docs\/$/, ''),
            target: '_self',
          },
          'Play ↗',
        ),
      'home-hero-after': () => h(HomeTerminal),
    });
  },
};
