"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from '@/components/theme-toggle'
import { Video, Clock, Users, LogOut, Play, ArrowLeft } from 'lucide-react'

interface Video {
  video_id: string
  name: string
  description: string | null
  iframe_link: string
  expiration_date: string | null
  created_at: string
}

interface Group {
  group_id: string
  group_name: string
}

export default function ClientPage() {
  const [loading, setLoading] = useState(true)
  const [videos, setVideos] = useState<Video[]>([])
  const [group, setGroup] = useState<Group | null>(null)
  const [clientInfo, setClientInfo] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const checkAccess = async () => {
      const accessInfo = localStorage.getItem('editHubAccess')

      if (!accessInfo) {
        router.push('/')
        return
      }

      const parsed = JSON.parse(accessInfo)

      if (parsed.role !== 'client') {
        router.push('/')
        return
      }

      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select(`*, groups (group_id, group_name)`)  
        .eq('access_code', parsed.code)
        .eq('active', true)
        .single()

      if (clientError || !clientData) {
        localStorage.removeItem('editHubAccess')
        router.push('/')
        return
      }

      setClientInfo(clientData)
      setGroup(clientData.groups)

      if (clientData.group_id) {
        const { data: videosData, error: videosError } = await supabase
          .from('videos')
          .select('*')
          .eq('group_id', clientData.group_id)
          .order('created_at', { ascending: false })

        if (!videosError && videosData) {
          const activeVideos = videosData.filter(video => {
            if (!video.expiration_date) return true
            return new Date(video.expiration_date) > new Date()
          })
          setVideos(activeVideos)
        }
      }

      setLoading(false)
    }

    checkAccess()
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('editHubAccess')
    router.push('/')
  }

  const handleBack = () => {
    router.push('/')
  }

  const isExpiringSoon = (expirationDate: string | null) => {
    if (!expirationDate) return false
    const expiry = new Date(expirationDate)
    const now = new Date()
    const hoursUntilExpiry = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60)
    return hoursUntilExpiry <= 24 && hoursUntilExpiry > 0
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading your videos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/70 backdrop-blur sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4 flex flex-wrap items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={handleBack} className="hover:scale-105 transition-transform">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                THE EDIT HUB
              </h1>
              <p className="text-sm text-muted-foreground">Welcome, {clientInfo?.client_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {group && (
              <Badge variant="secondary" className="flex items-center gap-2 px-3 py-1">
                <Users className="h-4 w-4" /> {group.group_name}
              </Badge>
            )}
            <ThemeToggle />
            <Button variant="outline" onClick={handleLogout} className="hover:scale-105 transition-transform">
              <LogOut className="h-4 w-4 mr-2" /> Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-10">
        {videos.length === 0 ? (
          <Card className="text-center py-16 animate-fade-in shadow-lg">
            <CardContent>
              <Video className="h-20 w-20 mx-auto text-muted-foreground mb-6 opacity-50" />
              <h3 className="text-2xl font-semibold mb-4">No Videos Available</h3>
              <p className="text-muted-foreground text-lg">
                There are no videos assigned to your group yet. Check back later!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
            {videos.map((video, index) => (
              <Card 
                key={video.video_id} 
                className="group hover:shadow-2xl transition-all duration-500 hover:scale-[1.015] animate-fade-in border border-muted"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors">
                        {video.name}
                      </CardTitle>
                      {video.description && (
                        <CardDescription className="text-sm text-muted-foreground mt-1">
                          {video.description}
                        </CardDescription>
                      )}
                    </div>
                    {video.expiration_date && (
                      <Badge 
                        variant={isExpiringSoon(video.expiration_date) ? "destructive" : "secondary"}
                        className="ml-2 flex items-center gap-1"
                      >
                        <Clock className="h-3 w-3" />
                        {isExpiringSoon(video.expiration_date) ? 'Expiring Soon' : 'Expires'}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {video.expiration_date && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Expires: {new Date(video.expiration_date).toLocaleDateString()}
                    </p>
                  )}
                  <Button 
                    className="w-full group-hover:scale-105 transition-transform bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
                    onClick={() => router.push(`/video/${video.video_id}`)}
                  >
                    <Play className="h-4 w-4 mr-2" /> Watch Video
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
