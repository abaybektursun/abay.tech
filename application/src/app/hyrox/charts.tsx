'use client'

import { useEffect } from 'react'
import start from './script'

// The page script of the article: it reads the reader's group and times and marks them on the charts.
export default function Charts() {
  useEffect(() => {
    start()
  }, [])
  return null
}
