import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import AppSelect from '../AppSelect.vue'

describe('AppSelect', () => {
  it('emits typed option values when selecting a custom option', async () => {
    const wrapper = mount(AppSelect, {
      props: {
        modelValue: true,
        label: '餐次状态',
        options: [
          { label: '开放订餐', value: true },
          { label: '关闭订餐', value: false },
        ],
      },
    })

    await wrapper.find('.ui-control__trigger').trigger('click')
    const options = wrapper.findAll('.ui-dropdown__option')

    expect(options).toHaveLength(2)
    await options[1]!.trigger('click')

    expect(wrapper.text()).toContain('餐次状态')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(wrapper.emitted('change')?.[0]).toEqual([false])
  })
})
