import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import SidePanel from '@/components/SidePanel.vue';
import { useEmbedsStore } from '@/stores/embeds';

describe('EmbedPanel visibility & sandboxing', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActivePinia(createPinia());
  });

  it('renders active embed inside sandboxed iframe without allow-same-origin and unmounts when closed unless keepRunning is true', async () => {
    const embeds = useEmbedsStore();
    embeds.addEmbed('Player <img onerror=alert(1)>', '<p>Music</p>', false);
    embeds.addEmbed('Board', '<p>Kanban</p>', true);
    embeds.state.activeIndex = 0;

    const wrapper = mount(SidePanel, {
      props: {
        activePanel: 'embed',
        now: new Date(),
        accent: '#ffb26b',
        reducedMotion: false,
      },
    });

    // Title renders as plain text, not raw HTML
    expect(wrapper.find('.embed-title').text()).toBe('Player <img onerror=alert(1)>');
    expect(wrapper.find('.embed-title img').exists()).toBe(false);

    // Active embed (keepRunning: false) AND second embed (keepRunning: true) are mounted initially
    const iframesOpen = wrapper.findAll('iframe');
    expect(iframesOpen).toHaveLength(2);
    for (const frame of iframesOpen) {
      const sandbox = frame.attributes('sandbox') || '';
      expect(sandbox).toContain('allow-scripts');
      expect(sandbox).not.toContain('allow-same-origin');
      expect(frame.attributes('referrerpolicy')).toBe('no-referrer');
    }

    // Closing the panel unmounts the non-keepRunning embed while keeping the keepRunning embed mounted!
    await wrapper.setProps({ activePanel: null });
    const iframesClosed = wrapper.findAll('iframe');
    expect(iframesClosed).toHaveLength(1);
    expect(iframesClosed[0].attributes('title')).toBe('Embed: Board');

    // If Board also has keepRunning turned off, closing the panel unmounts everything
    embeds.updateEmbed(embeds.state.items[1].id, 'Board', '<p>Kanban</p>', false);
    await wrapper.vm.$nextTick();
    expect(wrapper.findAll('iframe')).toHaveLength(0);
  });

  it('shows inline validation errors when saving an empty embed form', async () => {
    const wrapper = mount(SidePanel, {
      props: {
        activePanel: 'embed',
        now: new Date(),
        accent: '#ffb26b',
        reducedMotion: false,
      },
    });

    expect(wrapper.text()).toContain('No embeds yet');
    await wrapper.find('.embed-empty button').trigger('click');
    await wrapper.find('form.embed-form').trigger('submit.prevent');

    const alerts = wrapper.findAll('[role="alert"]');
    expect(alerts).toHaveLength(2);
    expect(alerts[0].text()).toContain('name');
    expect(alerts[1].text()).toContain('HTML');
  });
});
