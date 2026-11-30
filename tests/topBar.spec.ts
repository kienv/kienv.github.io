import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import TopBar from '@/components/TopBar.vue';

describe('TopBar intro control', () => {
  it('emits a replay request from the accessible replay button', async () => {
    const wrapper = mount(TopBar, {
      global: { plugins: [createPinia()] },
      props: {
        accent: '#ffb26b',
        sceneSelection: 'auto',
        searchEngine: 'google',
        settingsOpen: false,
      },
    });

    await wrapper.get('[aria-label="Replay app intro animation"]').trigger('click');

    expect(wrapper.emitted('replay-intro')).toHaveLength(1);
  });
});
