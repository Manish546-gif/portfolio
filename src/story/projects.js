import earth from '../assets/oneearth.webp'
import aman from '../assets/amanfx.png'
import shield from '../assets/shield.svg'
import resume from '../assets/Manish_Kumar.pdf?url'

export const projects = [
  {
    name:'AmanFX Media', image:aman, link:'https://www.amanfxmedia.com/',
    description:'I built a store that takes motion designers from checkout to activating a plugin inside After Effects. I reduced the hero video from 21 MB to 724 KB and supported the platform with more than 114 tests.',
    tech:'MERN · Adobe CEP · Razorpay · PayPal · Redis'
  },
  {
    name:'Shield Agent', image:shield, link:resume, action:'Read résumé details ↗',
    description:'This Chrome extension separates planning from browser navigation. I built an on-device filter that replaces personal data before it reaches a language model and stops the request when it detects high-risk secrets.',
    tech:'JavaScript · Chrome Extensions · ONNX Runtime Web'
  },
  {
    name:'1EARTH Properties', image:earth, link:'https://oneearthproperties.co.in/',
    description:'I built an animated property website for a client. Reusable React components keep listings consistent, and the page transitions and layouts adapt from desktop to phone.',
    tech:'React · Tailwind CSS · Framer Motion'
  }
]

export function initProjects(onOpenChange) {
  const dialog = document.querySelector('#project')
  const image = dialog.querySelector('img')
  const cards = document.querySelector('.cards')
  for (const project of projects) {
    const button = document.createElement('button')
    button.className = 'card'
    button.setAttribute('aria-haspopup','dialog')
    button.innerHTML = '<div><img loading="lazy" alt=""></div><span></span><small>View project ↗</small>'
    button.querySelector('img').src = project.image
    button.querySelector('span').textContent = project.name
    cards.append(button)
    button.onclick = () => {
      image.src = project.image
      image.alt = project.name + ' project cover'
      dialog.querySelector('h2').textContent = project.name
      dialog.querySelector('p').textContent = project.description
      dialog.querySelector('.stack').textContent = project.tech
      dialog.querySelector('a').href = project.link
      dialog.querySelector('a').textContent = project.action || 'Visit live site ↗'
      onOpenChange(true)
      dialog.showModal()
      dialog.scrollTop = 0
    }
  }
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close()
  }
  dialog.onclose = () => onOpenChange(false)
}
