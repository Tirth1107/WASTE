"use client"

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import MainAdminDashboard from '@/components/dashboards/main-admin-dashboard'
import AdminDashboard from '@/components/dashboards/admin-dashboard'
import ModeratorDashboard from '@/components/dashboards/moderator-dashboard'
import EditorDashboard from '@/components/dashboards/editor-dashboard'

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [userInfo, setUserInfo] = useState<any>(null)
  const router = useRouter()
  const params = useParams()
  const role = params.role as string

  useEffect(() => {
    const checkAccess = async () => {
      const accessInfo = localStorage.getItem('editHubAccess')
      
      if (!accessInfo) {
        router.push('/')
        return
      }

      const parsed = JSON.parse(accessInfo)
      
      if (parsed.role !== role) {
        router.push('/')
        return
      }

      // Verify code is still valid
      const { data, error } = await supabase
        .from('access_codes')
        .select('*')
        .eq('code', parsed.code)
        .eq('active', true)
        .single()

      if (error || !data) {
        localStorage.removeItem('editHubAccess')
        router.push('/')
        return
      }

      setUserInfo(data)
      setAuthorized(true)
      setLoading(false)
    }

    checkAccess()
  }, [role, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!authorized) {
    return null
  }

  const renderDashboard = () => {
    switch (role) {
      case 'main_admin':
        return <MainAdminDashboard userInfo={userInfo} />
      case 'admin':
        return <AdminDashboard userInfo={userInfo} />
      case 'moderator':
        return <ModeratorDashboard userInfo={userInfo} />
      case 'editor':
        return <EditorDashboard userInfo={userInfo} />
      default:
        return <div>Invalid role</div>
    }
  }

  return renderDashboard()
}
