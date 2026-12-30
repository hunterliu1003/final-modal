import type { FinalModalElement } from '@final-modal/web'
import { formatDay } from './booking'
import { makeBookingDialog } from './booking-dialog'
import dialogHtml from './booking-dialog.html?raw'
import { formatOpening, openingOn, openings, rates, visitDays } from './data'
import html from './demo.html?raw'
import './demo.css'

document.getElementById('app')!.innerHTML = html + dialogHtml

const today = document.querySelector('#today')!
const hours = document.querySelectorAll('#hours > div')
const text = document.querySelector('.visit__intro p')!
const opener = document.querySelector('.visit__intro button')!
const dialog = document.querySelector<FinalModalElement>('#booking')!

makeBookingDialog(dialog, {
  rates,
  getDays: () => visitDays(new Date()),
  onBooked: ({ day, time }) => text.textContent = `We expect you on ${formatDay(day)} at ${time}.`,
  onKept: kept => opener.textContent = kept ? 'Continue booking' : 'Book tickets',
})

showToday()
/** The page may have been open since yesterday. */
dialog.addEventListener('beforeopen', showToday)

function showToday() {
  const opening = openingOn(new Date())
  today.textContent = formatOpening(opening)
  hours.forEach((row, index) => row.ariaCurrent = openings[index] === opening ? 'date' : null)
}
