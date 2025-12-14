import { ReactNode } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import TaskQueue from '../TaskQueue'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="flex flex-col h-screen bg-bg-dark">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
      <TaskQueue />
    </div>
  )
}
