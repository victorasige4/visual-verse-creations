// Globe Study — Originkit

"use client"

import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { ArrowUpRight, Check, Pause, Play, type LucideIcon } from "lucide-react"
import "./contact-globe.css"

const MAX_DPR = 2
const FACE = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
const QA = Math.PI / 36 // 5 degrees, so the type does not shimmer between frames
const MW = 288
const MH = 144

// 288 x 144 one-bit land mask, inline so the component owns no external asset.
const LAND_B64 =
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPcBAOD/HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA" +
    "//+P//f/LwgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4/v/4/////wcAAAAEAPABAAAAfAAAAAAAAAAAAAAAAAAAAADg9w/4" +
    "/////wEAAP4AAAAAAAAA+AAAAAAAAAAAAAAAAAAAAIAG+Of//////wAAAHwGAAAAAAAAAAMAAAAAAAAAAAAAAACABwAc/4P/////" +
    "/wAAADAAAAAAQAAAAD4AAAAAAAAAAAAAAAAAfMbDcQAA/v///wAAAAAAAADABwAA//8HAMAPAAAAAAAAAABgAAAAAAAA/P///wAA" +
    "AAAAAABwAADg//8AAAAAAAAAAAAAAADwG457dwcA8P//HwAAAAAAAAAYAAD///9/eAAAAAAAAAAAAAD4/g0H/w8A8P//PwAAAAAA" +
    "AAAOgOv/////fwD/AAAAAAA/AAAA/B84/v8A8P//LwAAAAD4AAAA4PP//////////wAAAOD///H/+D/3cPgDoP//DwAAAID/BwAA" +
    "x/v/////////P4AA/P///////////////////////w8AAOcBAAgAAAAAAAAAAAAAgP///////////////////////wcAACYAAAQA" +
    "AAAAAAAAAAAAgf///////////////////////wMM8AAAAAAAAAAAAAAAAAAAIID/////////e+wPwH8AgA8AAP/5z///////////" +
    "//////8/ANH///////9/AIALgD8AAAAAwH/+//////////////////9/APj///////8fADwAAD8AAAAA8D/+////////////////" +
    "//sPAPC/+f////8fAPwAADgAAAAA8D/+////////////////D/wBAMCfAP////8PAPwYAAAAAAAA8H/4//////////////9/DgcA" +
    "AAAcAOD///8/APw/AAAAAAAQAB7w//////////////8BgAMAAAACAMD/////Afh/AAAAAAA4gBz+/////////////38A4AMAAMAA" +
    "AMD/////B/z/AAAAAABwwAb+/////////////x8A8AEAAAAAAAD/////P///AwAAAADmgOH//////////////z8A4AAAAAAAAAD+" +
    "////P/7/BwAAAAD28P////////////////8D4AAAAAAAAAD8////f/7/BwAAAADz+f////////////////8HIAAAAAAAAAD6////" +
    "////BAAAAABw/v////////////////8EAAAAAAAAAADo//////8jHgAAAACA//////////////////8MAAAAAAAAAADQ//////8O" +
    "PgAAAADw//////////////////8AAAAAAAAAAADg//////+PIAAAAADA////v////////////38EAAAAAAAAAADg////////AAAA" +
    "AACA//v/zD/8/////////z8AAAAAAAAAAADg//////8bAAAAAACA//N/gD///////////x8GAAAAAAAAAADw//////8AAAAAAAD+" +
    "B8c/AD/+/////////wcPAAAAAAAAAADg//////8AAAAAAAD+gx4/DH74/////////wABAAAAAAAAAADg/////x8AAAAAAAD+gbCn" +
    "///8////////fQABAAAAAAAAAADg/////w8AAAAAAAD/gCDn///4//////9/MgADAAAAAAAAAADA/////w8AAAAAAAD+AADm/3/4" +
    "//////8/cIABAAAAAAAAAADA/////wcAAAAAAAA44AHC///5////////4+ABAAAAAAAAAACA/////wcAAAAAAACI/wEA4P//////" +
    "////4OgAAAAAAAAAAAAA/////wMAAAAAAAD4/wAA4P//////////ADYAAAAAAAAAAAAA/P///wEAAAAAAAD+/wEA8P//////////" +
    "AQcAAAAAAAAAAAAA+P//fwAAAAAAAAD//w8P8P//////////AQEAAAAAAAAAAAAAyP//fwAAAAAAAAD//3//////////////AQAA" +
    "AAAAAAAAAAAA0P+PYQAAAAAAAAD//////z//////////AwAAAAAAAAAAAAAAoP8HwAAAAAAAAMD/////83/+////////AQAAAAAA" +
    "AAAAAAAAIP8DwAAAAAAAAOD/////5//I////////AAAAAAAAAAAAAAAAQP4DgAAAAAAAAPD/////z/+A////////AAAAAAAAAAAA" +
    "AAAAAPwDAAIAAAAAAPD/////z/8ZwP////9/AQAAAAAAAAAAAAAAAPgDQAAAAAAAAPj/////j/9/gP////8fAQAAAAAAAAAAAAAA" +
    "APADEAMAAAAAAPz/////v///AP9//P8DAAAAAAAAAAAAAAAAAPADAwwAAAAAAPj/////P/9/APw//B8AAAAAAAAAAAAIAAAAAPCH" +
    "A8AAAAAAAPj/////P/4/APwP+J8BAAAAAAAAAAAAAAAAAMD/A0YEAAAAAPj/////f/4fAPwH+B8AAwAAAAAAAAAAAAAAAAD/AQAA" +
    "AAAAAPj/////f/wHAPgD8D8AAwAAAAAAAAAAAAAAAADgHwAAAAAAAPj///////wDAPgAwH8AAQAAAAAAAAAAAAAAAADAHwAAAAAA" +
    "APz//////30AAPAAwH8AAAAAAAAAAAAAAAAAAAAAHAAAAAAAAPj//////wsAAPAAgH4AAQAAAAAAAAAAAAAAAAAAGEAAAAAAAPj/" +
    "/////wMBAPAAgHwAAAAAAAAAAAAAAAAAAAAAGPAhAAAAAPD///////cBAOAAgDiABAAAAAAAAAAAAAAAAAAAIPl/AAAAAOD/////" +
    "//8AAGABABBAFAAAAAAAAAAAAAAAAAAAgP7/AQAAAMD///////8AAAABgAAAHAAAAAAAAAAAAAAAAAAAAPz/AQAAAID///////8A" +
    "AAABAAEgCAAAAAAAAAAAAAAAAAAAAPz/HwAAAAD/8P///38AAAAAAANgAAAAAAAAAAAAAAAAAAAAAPz/fwAAAAAAoP///z8AAAAA" +
    "YAd4AAAAAAAAAAAAAAAAAAAAAPz/fwAAAAAAAP///x8AAAAAwAY8AAAAAAAAAAAAAAAAAAAAAP7//wAAAAAAAP///w8AAAAAgAc+" +
    "AAAAAAAAAAAAAAAAAAAAAP///wAAAAAAAP///wcAAAAAgIM/TwAAAAAAAAAAAAAAAAAAAP///wEAAAAAgP///wMAAAAAAIc/QAQA" +
    "AAAAAAAAAAAAAAAAgP///w8AAAAAgP///wEAAAAAAA6fAUQAAAAAAAAAAAAAAAAAAP////8AAAAAAP///wAAAAAAAB6ewuwDAgAA" +
    "AAAAAAAAAAAAgP////8DAAAAAP7//wAAAAAAABwAAvAPAgAAAAAAAAAAAAAAgP////8PAAAAAPz/fwAAAAAAABAAAMCfAQAAAAAA" +
    "AAAAAAAAAP////8PAAAAAPz//wAAAAAAAOADAIA/MAAAAAAAAAAAAAAAAP7///8PAAAAAPz/fwAAAAAAAAAPAMBngAAAAAAAAAAA" +
    "AAAAAP7///8PAAAAAPz//wAAAAAAAAAACABAAAAAAAAAAAAAAAAAAPz///8HAAAAAPj//wAAAAAAAAAAAAAAAAIAAAAAAAAAAAAA" +
    "APz///8DAAAAAPj//wAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAPj///8BAAAAAPz//4AAAAAAAAAAAB8GAAAAAAAAAAAAAAAAAPj/" +
    "//8BAAAAAPz//8EAAAAAAAAAIB8OAAAAAAAAAAAAAAAAAPD///8BAAAAAP7//+AAAAAAAAAA+B8OACAAAAAAAAAAAAAAAMD///8B" +
    "AAAAAP7/f/gAAAAAAAAA/H8eAAAAAAAAAAAAAAAAAID///8AAAAAAP7/H/gAAAAAAAAA/P8fAABAAAAAAAAAAAAAAAD///8AAAAA" +
    "APz/D3AAAAAAAAAA/v8/AAAAAAAAAAAAAAAAAAD///8AAAAAAPj/D3gAAAAAAADA//9/AAgAAAAAAAAAAAAAAAD//38AAAAAAPj/" +
    "DzgAAAAAAADw////AAAAAAAAAAAAAAAAAAD//x8AAAAAAPD/DzgAAAAAAAD4////AQAAAAAAAAAAAAAAAAD//wMAAAAAAPD/DzgA" +
    "AAAAAAD4////AwAAAAAAAAAAAAAAAID//wEAAAAAAPD/AwAAAAAAAAD4////AwAAAAAAAAAAAAAAAID//wEAAAAAAPD/AwAAAAAA" +
    "AAD4////BwAAAAAAAAAAAAAAAID//wEAAAAAAOD/AwAAAAAAAAD4////BwAAAAAAAAAAAAAAAID//wAAAAAAAOD/AQAAAAAAAADw" +
    "////BwAAAAAAAAAAAAAAAID//wAAAAAAAMD/AAAAAAAAAADw////AwAAAAAAAAAAAAAAAID/fwAAAAAAAIB/AAAAAAAAAADgf/z/" +
    "AwAAAAAAAAAAAAAAAID/PwAAAAAAAIA/AAAAAAAAAADgB/D/AQAAAAAAAAAAAAAAAMD/HQAAAAAAAIABAAAAAAAAAADwAND/AQAA" +
    "AAAAAAAAAAAAAMD/AwAAAAAAAAAAAAAAAAAAAAAAAID/AAAIAAAAAAAAAAAAAMD/BwAAAAAAAAAAAAAAAAAAAAAAAAD/AAAQAAAA" +
    "AAAAAAAAAOD/AwAAAAAAAAAAAAAAAAAAAAAAAAA+AABwAAAAAAAAAAAAAOA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAA" +
    "AAAAAOA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAOAPAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAGAAAAAAAAAAAA" +
    "AMAPAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAADAAAAAAAAAAAAAPAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMABAAAAAAAAAAAAAPAD" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAOABAAAAAAAAAAAAAPAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAHAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPADAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAPABAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPCBAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGABAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAA" +
    "AAAAAAAAAAAAAAAcAAAAAAAAAAAAAAA+AABAAJ8//j8PAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAPD/fwD///////8/AAAAAAAA" +
    "AAAAAAAAAIA+AAAAAAAAAAAAPP///8D/////////HwAAAAAAAAAAAAAAAIA9AAAAAAAA8Pz/////P/j//////////wMAAAAAAAAA" +
    "AMAAAPB9AAAAAID/////////P/7///////////8BAAAAAAAAAOABAwB/AAAAAPD///////////////////////8AAAAAAFACPoD/" +
    "//9/AAAAAPD//////////////////////x8AAAAA+P////////8HAAAAAP///////////////////////wcAAAAA/v///////wMA" +
    "AAAA/v///////////////////////wcAAAD8/////////w8AAA7w/////////////////////////w8AAMAB/////////wMAgB84" +
    "/////////////////////////wEAAAAA/P///////3/w4AcA/////////////////////////wAAAADg//////////8/gM//////" +
    "/////////////////////wMAAADg/////////////f///////////////////////////z8A7wMA/v//////////////////////" +
    "//////////////////8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
    "AAAAAAAAAAAA"

function num(v: unknown, fb: number): number {
    return typeof v === "number" && isFinite(v) ? v : fb
}

function clampN(v: number, lo: number, hi: number): number {
    return v < lo ? lo : v > hi ? hi : v
}

function parseRGB(input: string | undefined, fb: [number, number, number]): [number, number, number] {
    if (!input) return fb
    const str = String(input).trim()
    if (str.charAt(0) === "#") {
        let hex = str.slice(1)
        if (hex.length === 3 || hex.length === 4) {
            hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]
        }
        if (hex.length >= 6) {
            const r = parseInt(hex.slice(0, 2), 16)
            const g = parseInt(hex.slice(2, 4), 16)
            const b = parseInt(hex.slice(4, 6), 16)
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return [r, g, b]
        }
        return fb
    }
    const m = str.match(/[\d.]+/g)
    if (m && m.length >= 3) return [+m[0], +m[1], +m[2]]
    return fb
}

type Node = { lat: number; lon: number; land: boolean; c: string }

// Geographic anchors for the service icons, not office locations.
const locations: Record<string, [number, number]> = {
    "graphic-design": [-1,37],
    photography: [51,0],
    "web-ui-ux": [28,77],
    videography: [-22,-44],
    branding: [37,-122],
    "social-media": [-33,151],
}
const rad = Math.PI / 180
const pins = Object.fromEntries(Object.entries(locations).map(([id,[lat,lon]])=>
    [id,{lat:lat*rad,lon:-lon*rad}]))
const pinNames:Record<string,string> = {"graphic-design":"Graphics", photography:"Photo", "web-ui-ux":"Web & UI", videography:"Film", branding:"Branding", "social-media":"Social"}

type Service = { id:string; title:string; summary:string; Icon:LucideIcon }
interface Props {
    services:Service[]
    selectedTopics:string[]
    onToggleTopic:(title:string)=>void
}

export default function ContactGlobe({services,selectedTopics,onToggleTopic}:Props) {
    const selected = services.filter(service=>selectedTopics.includes(service.title))
    const [lastId,setLastId] = useState("")
    const active = selected.find(service=>service.id===lastId) ?? selected.at(-1)
    const [paused,setPaused] = useState(()=>matchMedia("(prefers-reduced-motion: reduce)").matches)
    const readout = useRef<HTMLDivElement>(null)
    const buttons = useRef(new Map<string,HTMLButtonElement>())
    const controls = useRef<{aim:(id:string)=>void; play:(value:boolean)=>void} | null>(null)
    const hold = () => {
        controls.current?.play(false)
        setPaused(true)
    }
    function toggle(service:Service) {
        const removing = selectedTopics.includes(service.title)
        const next = removing ? selected.filter(item=>item!==service).at(-1) : service
        setLastId(next?.id ?? "")
        onToggleTopic(service.title)
        if(next) {
            controls.current?.aim(next.id)
            setPaused(true)
            // If a pin was tapped near the fold, bring the description above the dock.
            requestAnimationFrame(()=>{
                const rect=readout.current?.getBoundingClientRect()
                if(!rect) return
                const clearance=matchMedia("(max-width:900px)").matches ? 108 : 16
                const overflow=rect.bottom+clearance-window.innerHeight
                if(overflow>0) window.scrollBy({top:overflow,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"})
            })
        }
    }
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const ptrRef = useRef({
        on: 0,
        x: -1e9,
        y: -1e9,
        dragging: 0,
        dx: 0,
        dy: 0,
    })

    const phrase = services.map(s=>s.title).join(" · ").toLowerCase()
    const vRef = useRef({
        base:"#9af5e5", phrase, density:0.89, glyphSize:0.89, speed:1,
        hover:1, radius:1.38, drift:0.58, letters:1, light:1,
    })
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext("2d")
        if (!ctx) {
            console.error("GlobeStudy: 2D context unavailable")
            return
        }

        // ---- land mask ----
        let land: Uint8Array | null = null
        try {
            const bin = atob(LAND_B64)
            land = new Uint8Array(bin.length)
            for (let i = 0; i < bin.length; i++) land[i] = bin.charCodeAt(i)
        } catch {
            land = null
        }
        const isLand = (lon: number, lat: number) => {
            if (!land) return false
            const gx = Math.floor(((lon + 180) / 360) * MW)
            const gy = Math.floor(((90 - lat) / 180) * MH)
            if (gx < 0 || gx >= MW || gy < 0 || gy >= MH) return false
            const b = gy * MW + gx
            return ((land[b >> 3] >> (b & 7)) & 1) === 1
        }

        let nodes: Node[] = []
        let builtKey = ""
        const build = (dens: number, letterK: number, text: string) => {
            // The grid is fine enough to draw a coastline; only every other land cell
            // carries a letter, which is as dense as type gets and stays readable.
            const step = 3.05 / dens
            nodes = []
            let k = 0
            let run = 0
            let sea3 = 0
            const every = letterK <= 0 ? 0 : Math.max(1, Math.round(2 / letterK))
            for (let lat = -86; lat <= 86; lat += step) {
                const rl = Math.cos((lat * Math.PI) / 180)
                const n = Math.max(1, Math.round(98 * dens * rl))
                for (let i = 0; i < n; i++) {
                    const lon = -180 + (360 * i) / n
                    const l = isLand(lon, lat)
                    if (!l && sea3++ % 2) continue // half the ocean carries the whole sphere
                    let letter = ""
                    if (l && every && run++ % every === 0) letter = text.charAt(k++ % text.length)
                    nodes.push({ lat: (lat * Math.PI) / 180, lon: (-lon * Math.PI) / 180, land: l, c: letter })
                }
            }
            builtKey = dens + "|" + letterK + "|" + text
        }

        const reduced = matchMedia("(prefers-reduced-motion: reduce)")
        let playing = !reduced.matches
        let target: typeof pins[string] | undefined
        let visible = false
        const entries = Object.entries(pins)
        const placed: number[] = []
        let raf = 0
        let last = performance.now()
        let lastPaint = 0
        let spin = Math.PI / 2 + 17 * rad
        let vel = 0.09
        let tilt = 0.24
        let vtilt = 0
        const zoom = 1
        const sea: number[] = []
        const soil: number[] = []
        const land8: number[][] = []

        const render = (now: number) => {
            raf = 0
            if (!visible || document.hidden) return
            if (!target && !ptrRef.current.dragging && now-lastPaint<30) { schedule(); return }
            lastPaint = now
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            const v = vRef.current
            const sp = v.speed as number


            const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
            const cw = canvas.clientWidth
            const ch = canvas.clientHeight
            if (!cw || !ch) return
            const bw = Math.max(1, Math.round(cw * dpr))
            const bh = Math.max(1, Math.round(ch * dpr))
            if (canvas.width !== bw || canvas.height !== bh) {
                canvas.width = bw
                canvas.height = bh
            }
            // setTransform is ABSOLUTE, so re-applying it per frame cannot compound.
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            ctx.clearRect(0, 0, cw, ch)

            const key = (v.density as number) + "|" + (v.letters as number) + "|" + (v.phrase as string)
            if (key !== builtKey) build(v.density as number, v.letters as number, v.phrase as string)

            const u = Math.min(cw, ch)
            const ptr = ptrRef.current
            const hv = (v.hover as number) * (ptr.on ? 1 : 0)

            const cx = cw / 2
            const cy = ch / 2
            const R = u * 0.318 * zoom * (v.radius as number)
            const fs = u * 0.0275 * Math.pow(zoom, 0.72) * (v.glyphSize as number)

            if (target) {
                const delta = Math.PI/2 - target.lon - spin
                const turn = Math.atan2(Math.sin(delta),Math.cos(delta))
                const rise = target.lat - tilt
                const ease = reduced.matches ? 1 : 1-Math.exp(-dt*8)
                spin += turn*ease
                tilt += rise*ease
                if (reduced.matches || Math.abs(turn)+Math.abs(rise)<0.002) target=undefined
            } else if (ptr.dragging || ptr.dx || ptr.dy) {
                // 1:1 with the hand: the pointer delta is an ARC on the sphere, so
                // arc / R is the angle it turned. Applied straight to spin/tilt, NOT
                // through `vel` — a per-frame delta fed to a per-second rate turned
                // the drag gain into a function of the refresh rate, and any frame
                // that saw no pointermove stopped the globe dead mid-gesture.
                const dspin = (-ptr.dx * u) / R
                const dtilt = (ptr.dy * u) / R
                ptr.dx = 0
                ptr.dy = 0
                spin += dspin
                tilt = clampN(tilt + dtilt, -1.15, 1.15)
                // a SMOOTHED rate carried alongside, so releasing on a paused frame
                // still coasts on the flick that preceded it
                const k = Math.min(1, dt / 0.07)
                const inv = 1 / Math.max(dt, 1 / 240)
                vel += (clampN(dspin * inv, -9, 9) - vel) * k
                vtilt += (clampN(dtilt * inv, -9, 9) - vtilt) * k
            } else if (playing && !ptr.on) {
                // Drift resumes when the pointer leaves the globe.
                const idle = 0.16 * (v.drift as number)
                vel += (idle - vel) * Math.min(1, (dt * sp) / 0.9)
                vtilt *= Math.exp(-dt * sp * 6.6)
                tilt = clampN(tilt + vtilt * dt * sp, -1.15, 1.15)
                tilt += (0.24 - tilt) * Math.min(1, (dt * sp) / 4)
                spin += vel * dt * sp
            }

            const cs = Math.cos(spin)
            const sn = Math.sin(spin)
            const ct = Math.cos(tilt)
            const st = Math.sin(tilt)

            // a soft pool of light under the cursor, so the type near it reads
            const lightK = (v.light as number) * hv
            const lx = lightK > 0 && !ptr.dragging ? ptr.x : -1e9
            const ly = lightK > 0 && !ptr.dragging ? ptr.y : -1e9
            const lr = u * 0.2
            const lr2 = lr * lr

            const ink = parseRGB(v.base as string, [226, 228, 233])
            const rgb = ink[0] + "," + ink[1] + "," + ink[2]
            const tone = (a: number) => "rgba(" + rgb + "," + clampN(a, 0, 1).toFixed(3) + ")"

            ctx.textAlign = "center"
            ctx.textBaseline = "middle"

            sea.length = 0
            soil.length = 0
            for (let bi = 0; bi < 8; bi++) if (land8[bi]) land8[bi].length = 0

            for (let i = 0; i < nodes.length; i++) {
                const nd = nodes[i]
                const cl = Math.cos(nd.lat)
                const x0 = cl * Math.cos(nd.lon)
                const y0 = Math.sin(nd.lat)
                const z0 = cl * Math.sin(nd.lon)
                const x1 = x0 * cs - z0 * sn
                const z1 = x0 * sn + z0 * cs
                const y2 = y0 * ct - z1 * st
                const z2 = y0 * st + z1 * ct
                if (z2 <= 0.02) continue // solid earth: the far side is hidden

                const px = cx + x1 * R
                const py = cy - y2 * R // canvas y grows downward
                const ddx = px - lx
                const ddy = py - ly
                const glow = ddx * ddx + ddy * ddy < lr2 ? (1 - Math.sqrt(ddx * ddx + ddy * ddy) / lr) * lightK : 0
                if (!nd.land) {
                    sea.push(px, py, Math.min(0.999, z2 + glow * 0.55))
                    continue
                }
                if (!nd.c) {
                    soil.push(px, py, Math.min(0.999, z2 + glow * 0.55))
                    continue
                }

                // tangent to this parallel, so the type runs east
                const tx0 = Math.sin(nd.lon)
                const tz0 = -Math.cos(nd.lon)
                const tx1 = tx0 * cs - tz0 * sn
                const tz1 = tx0 * sn + tz0 * cs
                const ang = Math.round(Math.atan2(tz1 * st, tx1) / QA) * QA
                const b = Math.min(7, Math.max(0, (Math.min(0.999, z2 + glow * 0.6) * 7.99) | 0))
                ;(land8[b] || (land8[b] = [])).push(px, py, ang, i)
            }

            // sea and land as a halftone, six depth passes each, one path per pass
            const dmin = Math.max(0.7, u * 0.0029)
            const dots = (list: number[], baseA: number, gain: number, grow: number) => {
                for (let lvl = 0; lvl < 6; lvl++) {
                    const z = (lvl + 0.5) / 6
                    const dsz = dmin * grow * (0.55 + 0.75 * z)
                    ctx.fillStyle = tone(baseA + gain * z)
                    ctx.beginPath()
                    for (let q = 0; q < list.length; q += 3) {
                        const lv = list[q + 2] >= 1 ? 5 : (list[q + 2] * 6) | 0
                        if (lv !== lvl) continue
                        ctx.rect(list[q] - dsz / 2, list[q + 1] - dsz / 2, dsz, dsz)
                    }
                    ctx.fill()
                }
            }
            dots(sea, 0.1, 0.22, 1.0)
            dots(soil, 0.34, 0.46, 1.7)

            // land: eight size buckets, so ctx.font is touched eight times, not a thousand
            for (let bi = 0; bi < 8; bi++) {
                const arr = land8[bi]
                if (!arr || !arr.length) continue
                const zb = (bi + 0.5) / 8
                ctx.font = "bold " + (fs * (0.42 + 0.58 * zb)).toFixed(2) + "px " + FACE
                ctx.fillStyle = tone(0.28 + 0.72 * Math.pow(zb, 0.6))
                for (let t = 0; t < arr.length; t += 4) {
                    ctx.save()
                    ctx.translate(arr[t], arr[t + 1])
                    ctx.rotate(arr[t + 2])
                    ctx.fillText(nodes[arr[t + 3]].c, 0, 0)
                    ctx.restore()
                }
            }

            // HTML pins use the canvas projection so they stay attached during a drag.
            placed.length=0
            for (const [id,pn] of entries) {
                const button = buttons.current.get(id)
                if (!button) continue
                const cl = Math.cos(pn.lat)
                const z = cl * Math.sin(pn.lon+spin)
                const y = Math.sin(pn.lat)
                const depth = y*st + z*ct
                const px = cx + cl*Math.cos(pn.lon+spin)*R
                const py = cy - (y*ct - z*st)*R
                let hidden = depth < 0.16
                for(let i=0;i<placed.length;i+=2) {
                    if(Math.abs(placed[i]-px)<60 && Math.abs(placed[i+1]-py)<59) hidden=true
                }
                if(button.hidden!==hidden) button.hidden=hidden
                if(hidden) continue
                placed.push(px,py)
                button.style.transform = 'translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%)'
            }
            if (target || (playing && !ptr.on)) schedule()
        }
        function schedule(){
            if(!raf && visible && !document.hidden) raf=requestAnimationFrame(render)
        }
        const wake=()=>{
            if(document.hidden || !visible){cancelAnimationFrame(raf);raf=0}
            else schedule()
        }
        controls.current={
            aim(id){target=pins[id];playing=false;vel=vtilt=0;schedule()},
            play(value){playing=value;target=undefined;vel=vtilt=0;schedule()},
        }
        const observe=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
        observe.observe(canvas)
        const resize=new ResizeObserver(schedule)
        resize.observe(canvas)
        document.addEventListener("visibilitychange",wake)
        const onMotion=()=>{if(reduced.matches){controls.current?.play(false);setPaused(true)}}
        reduced.addEventListener("change",onMotion)

        // Convert CSS pointer coordinates into the canvas coordinate system.
        const stage = canvas.parentElement!
        let moved = false
        let lastX = 0
        let lastY = 0
        const localPoint = (e: PointerEvent) => {
            const r = canvas.getBoundingClientRect()
            if (r.width <= 0 || r.height <= 0) return null
            const cw = canvas.clientWidth
            const ch = canvas.clientHeight
            return { x: ((e.clientX - r.left) / r.width) * cw, y: ((e.clientY - r.top) / r.height) * ch }
        }
        const track = (e: PointerEvent) => {
            if(!e.isPrimary) return
            const p = localPoint(e)
            if (!p) return
            const ptr = ptrRef.current
            ptr.on = 1
            if (ptr.dragging) {
                if(!moved) {
                    if(Math.hypot(p.x-lastX,p.y-lastY)<6) return
                    moved=true
                    if(e.buttons) stage.setPointerCapture(e.pointerId)
                }
                const u = Math.min(canvas.clientWidth, canvas.clientHeight)
                ptr.dx += (p.x - lastX) / u
                ptr.dy += (p.y - lastY) / u

            }
            ptr.x = p.x
            ptr.y = p.y
            lastX = p.x
            lastY = p.y
            schedule()
        }
        const onDown = (e: PointerEvent) => {
            const p = localPoint(e)
            if (!p) return
            const ptr = ptrRef.current
            if(!e.isPrimary || e.button!==0) return
            moved=false
            ptr.dragging = 1
            target=undefined
            ptr.on=1
            schedule()
            ptr.x = p.x
            ptr.y = p.y
            lastX = p.x
            lastY = p.y
        }
        const preventDragClick = (event:MouseEvent) => {
            if(moved && event.detail>0) event.stopPropagation()
        }
        // Released on WINDOW, not the host: a pointer that leaves mid-drag never
        // fires pointerup on the canvas and the globe would stay stuck to it.
        const onUp = (event: PointerEvent) => {
            const ptr = ptrRef.current
            if(!event.isPrimary || !ptr.dragging) return
            ptr.dragging=0
            if(event.pointerType!=="mouse" || !stage.matches(":hover")) ptr.on=0
            schedule()
        }
        const onEnter = (event:PointerEvent) => {
            if(event.pointerType==="mouse") ptrRef.current.on=1
        }
        const onLeave = () => {
            if (!ptrRef.current.dragging) ptrRef.current.on = 0
            schedule()
        }
        stage.addEventListener("pointermove", track)
        canvas.addEventListener("pointerenter", track)
        stage.addEventListener("click",preventDragClick,true)
        stage.addEventListener("pointerenter", onEnter)
        stage.addEventListener("pointerleave", onLeave)
        stage.addEventListener("pointerdown", onDown)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)
        return () => {
            cancelAnimationFrame(raf)
            stage.removeEventListener("click",preventDragClick,true)
            controls.current=null
            observe.disconnect()
            resize.disconnect()
            document.removeEventListener("visibilitychange",wake)
            reduced.removeEventListener("change",onMotion)
            stage.removeEventListener("pointermove", track)
            canvas.removeEventListener("pointerenter", track)
            stage.removeEventListener("pointerenter", onEnter)
            stage.removeEventListener("pointerleave", onLeave)
            stage.removeEventListener("pointerdown", onDown)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
        }
    }, [])

    return (
        <div className="vv-signal-console vv-globe">
            <div className="vv-signal-console-head">
                <span>Explore our services</span>
                <button type="button" className="vv-globe-play"
                    aria-label={paused?"Rotate globe":"Pause globe"}
                    onClick={()=>{controls.current?.play(paused);setPaused(!paused)}}>
                    {paused?<Play size={15}/>:<Pause size={15}/>}
                </button>
            </div>
            <div className="vv-globe-stage">
                <canvas ref={canvasRef} aria-hidden="true"/>
                {services.map(service=><button key={service.id}
                    type="button" className="vv-globe-pin" hidden
                    ref={el=>{if(el) buttons.current.set(service.id,el);else buttons.current.delete(service.id)}}
                    onPointerDown={hold}
                    onFocus={hold}
                    aria-label={service.title} title={service.title}
                    aria-pressed={selectedTopics.includes(service.title)}
                    onClick={()=>toggle(service)}>
                    <service.Icon size={18} aria-hidden="true"/>
                    <span>{pinNames[service.id] ?? service.title}</span>
                </button>)}
            </div>
            <div className="vv-globe-key" role="group" aria-label="All services">
                {services.map(service=><button type="button" key={service.id}
                    title={service.title} aria-label={service.title}
                    aria-pressed={selectedTopics.includes(service.title)}
                    onClick={()=>toggle(service)}>
                    <service.Icon size={18} aria-hidden="true"/>
                    <span>{pinNames[service.id] ?? service.title}</span>
                    {selectedTopics.includes(service.title)&&<Check size={13} aria-hidden="true"/>}
                </button>)}
            </div>
            <div ref={readout} className="vv-signal-readout">
                <div aria-live="polite" aria-atomic="true">
                    <small>{selected.length ? selected.length+" of "+services.length+" selected" : "Drag to rotate"}</small>
                    <strong>{active?.title ?? "What are you dreaming up?"}</strong>
                    <p>{active?.summary ?? "Pick a pin or an icon to explore a service. Choose as many as you like, then send us your brief."}</p>
                </div>
                <a href="#send-a-message" aria-label={selected.length?"Continue with selected services":"Continue to the contact form"}><ArrowUpRight size={22}/></a>
            </div>
        </div>
    )
}
