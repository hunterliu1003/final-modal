import { createModal } from '@final-modal/web'

export const outside = createModal({
  attributes: { id: 'o', class: 'center' },
  content: '<div class="box"><button id="o-close" type="button" onclick="this.closest(\'final-modal\').close()">Close</button></div>',
})
