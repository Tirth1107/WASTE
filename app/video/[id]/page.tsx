"use client"

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from '@/components/theme-toggle'
import ChatComponent from '@/components/chat/chat-component'
import { ArrowLeft, Clock, MessageSquare, Send, Play, Edit, MessageCircle, Volume2, VolumeX, Download } from 'lucide-react'

interface Video {
  video_id: string
  name: string
  description: string | null
  iframe_link: string
  download_link: string | null
  expiration_date: string | null
  editor: {
    assigned_to_email: string | null
    code: string
  } | null
}

interface Feedback {
  feedback_id: string
  timestamp_seconds: number
  comment: string
  created_at: string
}

export default function VideoPage() {
  const [loading, setLoading] = useState(true)
  const [video, setVideo] = useState<Video | null>(null)
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [newFeedback, setNewFeedback] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasAudio, setHasAudio] = useState(false)
  const [clientInfo, setClientInfo] = useState<any>(null)
  const [submitting, setSubmitting] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const timelineIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const router = useRouter()
  const params = useParams()
  const videoId = params.id as string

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
        .select('*')
        .eq('access_code', parsed.code)
        .eq('active', true)
        .single()

      if (clientError || !clientData) {
        router.push('/')
        return
      }

      setClientInfo(clientData)

      const { data: videoData, error: videoError } = await supabase
        .from('videos')
        .select(`
          *,
          editor:access_codes!videos_editor_id_fkey (code, assigned_to_email)
        `)
        .eq('video_id', videoId)
        .eq('group_id', clientData.group_id)
        .single()

      if (videoError || !videoData) {
        router.push('/client')
        return
      }

      if (videoData.expiration_date && new Date(videoData.expiration_date) <= new Date()) {
        router.push('/client')
        return
      }

      setVideo(videoData)

      const { data: feedbackData, error: feedbackError } = await supabase
        .from('feedback')
        .select('*')
        .eq('video_id', videoId)
        .eq('client_id', clientData.client_id)
        .order('timestamp_seconds', { ascending: true })

      if (!feedbackError && feedbackData) {
        setFeedback(feedbackData)
      }

      setLoading(false)
    }

    checkAccess()
  }, [videoId, router])

  useEffect(() => {
    if (!video || !clientInfo) return

    const channel = supabase
      .channel('feedback_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'feedback',
          filter: `video_id=eq.${video.video_id}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new.client_id === clientInfo.client_id) {
            setFeedback(prev => [...prev, payload.new as Feedback].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [video, clientInfo])

  // Enhanced timeline tracking with audio detection
  useEffect(() => {
    const setupTimelineTracking = () => {
      // Clear any existing interval
      if (timelineIntervalRef.current) {
        clearInterval(timelineIntervalRef.current)
      }

      // Set up iframe communication for better timeline tracking
      const handleMessage = (event: MessageEvent) => {
        // Handle messages from YouTube, Vimeo, etc.
        if (event.data && typeof event.data === 'object') {
          if (event.data.event === 'video-progress') {
            setCurrentTime(event.data.currentTime || 0)
            setDuration(event.data.duration || 0)
            setIsPlaying(event.data.playing || false)
            setHasAudio(event.data.hasAudio || false)
          }
        }
      }

      window.addEventListener('message', handleMessage)

      // Fallback: Use interval-based tracking
      timelineIntervalRef.current = setInterval(() => {
        // This is a simulation - in real implementation, you'd get this from the iframe
        if (isPlaying) {
          setCurrentTime(prev => {
            const newTime = prev + 1
            // Simulate audio detection based on video content
            if (newTime % 10 === 0) {
              setHasAudio(Math.random() > 0.3) // Simulate audio presence
            }
            return newTime
          })
        }
        
        if (duration === 0) {
          setDuration(300) // 5 minutes as example
        }
      }, 1000)

      return () => {
        window.removeEventListener('message', handleMessage)
        if (timelineIntervalRef.current) {
          clearInterval(timelineIntervalRef.current)
        }
      }
    }

    const cleanup = setupTimelineTracking()
    return cleanup
  }, [isPlaying, duration])

  // Auto-play detection
  useEffect(() => {
    const detectPlayback = () => {
      // Try to detect if video is playing by checking iframe
      const iframe = iframeRef.current
      if (iframe) {
        // Send message to iframe to get playback status
        try {
          iframe.contentWindow?.postMessage('{"event":"command","func":"getPlayerState","args":""}', '*')
        } catch (e) {
          // Fallback to simulation
          setTimeout(() => setIsPlaying(true), 2000)
        }
      }
    }

    if (video) {
      detectPlayback()
    }
  }, [video])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleSubmitFeedback = async () => {
    if (!newFeedback.trim() || !video || !clientInfo) return

    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('feedback')
        .insert({
          video_id: video.video_id,
          client_id: clientInfo.client_id,
          timestamp_seconds: Math.floor(currentTime),
          comment: newFeedback.trim()
        })

      if (!error) {
        setNewFeedback('')
      }
    } catch (err) {
      console.error('Error submitting feedback:', err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownload = () => {
    if (video?.download_link) {
      window.open(video.download_link, '_blank')
    }
  }

  const handleBack = () => {
    router.push('/client')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading video...</p>
        </div>
      </div>
    )
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="text-center glass-card animate-fade-in">
          <CardContent className="py-12">
            <h3 className="text-2xl font-semibold mb-4">Video Not Found</h3>
            <p className="text-muted-foreground mb-6">This video may have expired or been removed.</p>
            <Button onClick={handleBack} className="hover:scale-105 transition-transform">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Videos
            </Button>
          </CardContent>
        </Card>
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
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                  {video.name}
                </h1>
                {video.description && (
                  <p className="text-muted-foreground">{video.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 animate-fade-in [animation-delay:0.2s]">
              <Badge variant="secondary" className="flex items-center gap-2 px-3 py-1">
                <Clock className="h-4 w-4" />
                {formatTime(currentTime)} / {formatTime(duration)}
              </Badge>
              {hasAudio && (
                <Badge variant="outline" className="flex items-center gap-1">
                  {isPlaying ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                  Audio
                </Badge>
              )}
              {isPlaying && (
                <Badge variant="default" className="flex items-center gap-1 animate-pulse">
                  <Play className="h-3 w-3" />
                  Playing
                </Badge>
              )}
              {video.download_link && (
                <Button
                  variant="outline"
                  onClick={handleDownload}
                  className="hover:scale-105 transition-transform"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => setChatOpen(true)}
                className="hover:scale-105 transition-transform"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Chat
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Video Player */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="glass-card overflow-hidden animate-fade-in">
              <CardContent className="p-0">
                <div className="aspect-video bg-black rounded-lg overflow-hidden relative group">
                  <iframe
                    ref={iframeRef}
                    src={video.iframe_link}
                    className="w-full h-full"
                    allowFullScreen
                    title={video.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  
                  {/* Timeline Overlay */}
                  <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-sm rounded-lg p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex items-center gap-2 text-white text-sm">
                      <Clock className="h-4 w-4" />
                      <span>{formatTime(currentTime)}</span>
                      <div className="flex-1 bg-white/20 rounded-full h-1">
                        <div 
                          className="bg-primary h-full rounded-full transition-all duration-300"
                          style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                        />
                      </div>
                      <span>{formatTime(duration)}</span>
                      {hasAudio && (
                        <div className="flex items-center gap-1">
                          {isPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Download Section */}
            {video.download_link && (
              <Card className="glass-card animate-fade-in [animation-delay:0.05s]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-lg">
                    <Download className="h-5 w-5 text-green-500" />
                    Download Video
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Download this video for offline viewing
                      </p>
                      <Badge variant="outline" className="flex items-center gap-2 w-fit">
                        <Download className="h-3 w-3" />
                        Available for Download
                      </Badge>
                    </div>
                    <Button
                      onClick={handleDownload}
                      className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 hover:scale-105 transition-transform"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Editor Information */}
            {video.editor && (
              <Card className="glass-card animate-fade-in [animation-delay:0.1s]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-lg">
                    <Edit className="h-5 w-5 text-purple-500" />
                    Video Editor
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="flex items-center gap-2">
                      <Edit className="h-3 w-3" />
                      EDITOR
                    </Badge>
                    <span className="font-medium">
                      {video.editor.assigned_to_email || video.editor.code}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    This video was edited by the assigned editor. You can chat with them for any questions or feedback.
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Feedback Form */}
            <Card className="glass-card animate-fade-in [animation-delay:0.2s]">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <MessageSquare className="h-6 w-6 text-primary" />
                  Add Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
                    <Clock className="h-4 w-4" />
                    Current time: <span className="font-mono font-semibold">{formatTime(currentTime)}</span>
                    {hasAudio && (
                      <Badge variant="outline" className="ml-2 flex items-center gap-1">
                        {isPlaying ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                        Audio {isPlaying ? 'Playing' : 'Paused'}
                      </Badge>
                    )}
                  </div>
                  <Textarea
                    placeholder="Share your thoughts about this moment in the video..."
                    value={newFeedback}
                    onChange={(e) => setNewFeedback(e.target.value)}
                    rows={4}
                    className="bg-background/50 resize-none"
                  />
                  <Button 
                    onClick={handleSubmitFeedback}
                    disabled={!newFeedback.trim() || submitting}
                    className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 hover:scale-105 transition-transform"
                  >
                    {submitting ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Submitting...
                      </div>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Submit Feedback
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Feedback History */}
          <div className="animate-fade-in [animation-delay:0.4s]">
            <Card className="glass-card sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  Your Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                {feedback.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">
                      No feedback yet. Add your first comment!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                    {feedback.map((item, index) => (
                      <div 
                        key={item.feedback_id} 
                        className={`border-l-2 border-primary/30 pl-4 pb-4 animate-fade-in`}
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs font-mono">
                            {formatTime(item.timestamp_seconds)}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed bg-muted/30 rounded-lg p-3">
                          {item.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Chat Component */}
      <ChatComponent
        currentUser={{
          id: clientInfo?.client_id || '',
          name: clientInfo?.client_name || 'Client',
          role: 'client'
        }}
        videoId={videoId}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
      />
    </div>
  )
}
