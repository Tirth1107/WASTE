"use client"

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { MessageCircle, Send, Users, X } from 'lucide-react'

interface ChatMessage {
  message_id: string
  sender_name: string
  sender_role: string
  message_text: string
  created_at: string
}

interface ChatUser {
  id: string
  name: string
  role: string
}

interface ChatComponentProps {
  currentUser: ChatUser
  videoId?: string
  isOpen: boolean
  onClose: () => void
}

export default function ChatComponent({ currentUser, videoId, isOpen, onClose }: ChatComponentProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [participants, setParticipants] = useState<ChatUser[]>([])
  const [roomId, setRoomId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    if (isOpen) {
      initializeChat()
    }
  }, [isOpen, videoId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const initializeChat = async () => {
    setLoading(true)
    try {
      let room = null

      if (videoId) {
        // Video-specific chat
        const { data: existingRoom } = await supabase
          .from('chat_rooms')
          .select('*')
          .eq('room_type', 'video')
          .eq('video_id', videoId)
          .single()

        if (existingRoom) {
          room = existingRoom
        } else {
          const { data: newRoom } = await supabase
            .from('chat_rooms')
            .insert({
              room_type: 'video',
              video_id: videoId
            })
            .select()
            .single()
          room = newRoom
        }
      } else {
        // General chat room
        const { data: existingRoom } = await supabase
          .from('chat_rooms')
          .select('*')
          .eq('room_type', 'direct')
          .is('video_id', null)
          .single()

        if (existingRoom) {
          room = existingRoom
        } else {
          const { data: newRoom } = await supabase
            .from('chat_rooms')
            .insert({
              room_type: 'direct'
            })
            .select()
            .single()
          room = newRoom
        }
      }

      if (room) {
        setRoomId(room.room_id)
        
        // Add current user as participant
        await supabase
          .from('chat_participants')
          .upsert({
            room_id: room.room_id,
            user_id: currentUser.id,
            user_type: currentUser.role,
            user_name: currentUser.name
          })

        // Load messages and participants
        await Promise.all([
          loadMessages(room.room_id),
          loadParticipants(room.room_id)
        ])

        // Set up real-time subscription
        setupRealtimeSubscription(room.room_id)
      }
    } catch (error) {
      console.error('Error initializing chat:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMessages = async (roomId: string) => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(50)

    if (data) {
      setMessages(data)
    }
  }

  const loadParticipants = async (roomId: string) => {
    const { data } = await supabase
      .from('chat_participants')
      .select('*')
      .eq('room_id', roomId)

    if (data) {
      setParticipants(data.map(p => ({
        id: p.user_id,
        name: p.user_name,
        role: p.user_type
      })))
    }
  }

  const setupRealtimeSubscription = (roomId: string) => {
    const channel = supabase
      .channel(`chat_${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as ChatMessage])
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_participants',
          filter: `room_id=eq.${roomId}`
        },
        () => {
          loadParticipants(roomId)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !roomId) return

    try {
      await supabase
        .from('chat_messages')
        .insert({
          room_id: roomId,
          sender_id: currentUser.id,
          sender_name: currentUser.name,
          sender_role: currentUser.role,
          message_text: newMessage.trim()
        })

      setNewMessage('')
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'main_admin': return 'bg-red-500'
      case 'admin': return 'bg-blue-500'
      case 'moderator': return 'bg-green-500'
      case 'editor': return 'bg-purple-500'
      case 'client': return 'bg-gray-500'
      default: return 'bg-gray-400'
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl h-[600px] glass-card border-0">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-primary" />
              {videoId ? 'Video Discussion' : 'Team Chat'}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex flex-1 gap-4 min-h-0">
          {/* Chat Messages */}
          <div className="flex-1 flex flex-col min-h-0">
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-sm text-muted-foreground">Loading chat...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground/50 mb-2" />
                    <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div key={message.message_id} className="flex gap-3 animate-fade-in">
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarFallback className={`text-white text-xs ${getRoleColor(message.sender_role)}`}>
                          {message.sender_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{message.sender_name}</span>
                          <Badge variant="outline" className="text-xs capitalize">
                            {message.sender_role.replace('_', ' ')}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(message.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed bg-muted/30 rounded-lg p-2">
                          {message.message_text}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="flex gap-2 pt-4 border-t">
              <Input
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 bg-background/50"
              />
              <Button 
                onClick={sendMessage} 
                disabled={!newMessage.trim()}
                className="hover:scale-105 transition-transform"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Participants Sidebar */}
          <div className="w-48 border-l pl-4">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Participants ({participants.length})</span>
            </div>
            <div className="space-y-2">
              {participants.map((participant) => (
                <div key={participant.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className={`text-white text-xs ${getRoleColor(participant.role)}`}>
                      {participant.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{participant.name}</p>
                    <Badge variant="outline" className="text-xs capitalize">
                      {participant.role.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
