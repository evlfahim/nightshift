import './style.css'
import { mountNightShift } from './ui/app'

const root = document.querySelector<HTMLElement>('#app')
if (root) mountNightShift(root)
