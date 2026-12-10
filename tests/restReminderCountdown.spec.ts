import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import RestReminderCountdown from '@/components/RestReminderCountdown.vue';

describe('rest reminder countdown', () => {
  it('shows remaining time and shifts color as the rest gets closer', async () => {
    const wrapper = mount(RestReminderCountdown, {
      props: { remainingMs: 60 * 60 * 1000 },
    });

    expect(wrapper.text()).toContain('1:00:00');
    expect(wrapper.attributes('data-tone')).toBe('calm');

    await wrapper.setProps({ remainingMs: 15 * 60 * 1000 });
    expect(wrapper.text()).toContain('15:00');
    expect(wrapper.attributes('data-tone')).toBe('soon');

    await wrapper.setProps({ remainingMs: 5 * 60 * 1000 });
    expect(wrapper.text()).toContain('05:00');
    expect(wrapper.attributes('data-tone')).toBe('urgent');
  });

  it('shows seconds in the final minute', () => {
    const wrapper = mount(RestReminderCountdown, {
      props: { remainingMs: 12_000 },
    });

    expect(wrapper.text()).toContain('00:12');
  });

  it('emits open-rest when tapped', async () => {
    const wrapper = mount(RestReminderCountdown, {
      props: { remainingMs: 60_000 },
    });

    await wrapper.trigger('click');
    expect(wrapper.emitted('open-rest')).toHaveLength(1);
  });
});
