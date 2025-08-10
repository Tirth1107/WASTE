"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from '@/components/theme-toggle'
import ChatComponent from '@/components/chat/chat-component'
import { Video, MessageCircle, LogOut, Edit, ArrowLeft } from 'lucide-react'

interface EditorDashboardProps {
  userInfo: any
}

export default function EditorDashboard({ userInfo }: EditorDashboardProps) {
  const [videos, setVideos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    loadAssignedVideos()
  }, [])

  const loadAssignedVideos = async () => {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select(`
          *,
          groups (group_name)
        `)
        .eq('editor_id', userInfo.id)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setVideos(data)
      }
    } catch (error) {
      console.error('Error loading videos:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('editHubAccess')
    router.push('/')
  }

  const handleBack = () => {
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 animate-fade-in">
              <Button variant="ghost" onClick={handleBack} className="hover:scale-105 transition-transform">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center gap-3">
                <Edit className="h-8 w-8 text-purple-500 animate-pulse" />
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Editor Dashboard
                  </h1>
                  <p className="text-muted-foreground">THE EDIT HUB - Video Editor Panel</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 animate-fade-in [animation-delay:0.2s]">
              <Button
                variant="outline"
                onClick={() => setChatOpen(true)}
                className="hover:scale-105 transition-transform"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Chat
              </Button>
              <ThemeToggle />
              <Button variant="outline" onClick={handleLogout} className="hover:scale-105 transition-transform">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Card */}
        <Card className="glass-card hover:scale-105 transition-all duration-300 animate-fade-in mb-8">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Assigned Videos</CardTitle>
            <Video className="h-5 w-5 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{videos.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Videos assigned to you for editing
            </p>
          </CardContent>
        </Card>

        {/* Videos Table */}
        <Card className="glass-card animate-fade-in [animation-delay:0.2s]">
          <CardHeader>
            <CardTitle className="text-2xl">My Assigned Videos</CardTitle>
            <CardDescription className="text-base">Videos you are responsible for editing</CardDescription>
          </CardHeader>
          <CardContent>
            {videos.length === 0 ? (
              <div className="text-center py-12">
                <Video className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Videos Assigned</h3>
                <p className="text-muted-foreground">
                  You don't have any videos assigned for editing yet.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border bg-background/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Video Name</TableHead>
                      <TableHead className="font-semibold">Group</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Created</TableHead>
                      <TableHead className="font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {videos.map((video, index) => (
                      <TableRow 
                        key={video.video_id} 
                        className={`hover:bg-muted/50 transition-colors animate-fade-in`}
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <TableCell className="font-semibold">{video.name}</TableCell>
                        <TableCell>{video.groups?.group_name}</TableCell>
                        <TableCell>
                          {video.expiration_date && new Date(video.expiration_date) <= new Date() ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : (
                            <Badge variant="secondary">Active</Badge>
                          )}
                        </TableCell>
                        <TableCell>{new Date(video.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/video/${video.video_id}`)}
                            className="hover:scale-105 transition-transform"
                          >
                            <Video className="h-4 w-4 mr-2" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Chat Component */}
      <ChatComponent
        currentUser={{
          id: userInfo.id,
          name: userInfo.assigned_to_email || userInfo.code,
          role: userInfo.role
        }}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
      />
    </div>
  )
}
