import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { FeedPost } from '../types';
import { formatCount } from '../lib/imageUtils';

interface ProfileEngagementChartProps {
  authoredPosts: FeedPost[];
  followingPosts: FeedPost[];
  onOpenCreate: () => void;
}

interface DailyEngagementPoint {
  key: string;
  label: string;
  fullDate: string;
  likes: number;
  comments: number;
}

type MetricScope = 'my_posts' | 'following';

function buildSevenDaySeries(posts: FeedPost[]): DailyEngagementPoint[] {
  const now = new Date();
  const days: DailyEngagementPoint[] = [];
  const indexByKey = new Map<string, number>();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const label =
      offset === 0
        ? 'Today'
        : d.toLocaleDateString('en-US', { weekday: 'short' });
    const fullDate = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    indexByKey.set(key, days.length);
    days.push({ key, label, fullDate, likes: 0, comments: 0 });
  }

  posts.forEach((post) => {
    const d = new Date(post.createdAtMs);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const idx = indexByKey.get(key);
    if (idx !== undefined) {
      days[idx].likes += post.likesCount;
      days[idx].comments += post.commentsCount;
    }
  });

  return days;
}

export const ProfileEngagementChart: React.FC<ProfileEngagementChartProps> = ({
  authoredPosts,
  followingPosts,
  onOpenCreate,
}) => {
  const [scope, setScope] = useState<MetricScope>(() =>
    authoredPosts.length > 0 ? 'my_posts' : 'following'
  );
  const [hovered, setHovered] = useState<{
    point: DailyEngagementPoint;
    x: number;
    y: number;
  } | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(640);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Switch automatically to My Posts when the user publishes their first post
  const prevAuthoredCount = useRef(authoredPosts.length);
  useEffect(() => {
    if (prevAuthoredCount.current === 0 && authoredPosts.length > 0) {
      setScope('my_posts');
    }
    prevAuthoredCount.current = authoredPosts.length;
  }, [authoredPosts.length]);

  const activePosts = scope === 'my_posts' ? authoredPosts : followingPosts;

  const data = useMemo(() => buildSevenDaySeries(activePosts), [activePosts]);

  const totals = useMemo(
    () =>
      data.reduce(
        (acc, item) => ({
          likes: acc.likes + item.likes,
          comments: acc.comments + item.comments,
        }),
        { likes: 0, comments: 0 }
      ),
    [data]
  );

  // Responsive container width observer
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(260, Math.floor(el.getBoundingClientRect().width));
      setContainerWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // D3 Dual-Metric Visualization: Likes (bars) + Comments (smooth trend line & dots)
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const height = 166;
    const margin = { top: 14, right: 34, bottom: 26, left: 40 };
    const innerWidth = Math.max(160, containerWidth - margin.left - margin.right);
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const g = svg
      .attr('width', containerWidth)
      .attr('height', height)
      .attr('viewBox', `0 0 ${containerWidth} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scaleBand<string>()
      .domain(data.map((d) => d.key))
      .range([0, innerWidth])
      .paddingInner(0.42)
      .paddingOuter(0.18);

    const maxLikes = d3.max(data, (d) => d.likes) || 0;
    const maxComments = d3.max(data, (d) => d.comments) || 0;

    const yLikes = d3
      .scaleLinear()
      .domain([0, maxLikes > 0 ? Math.ceil(maxLikes * 1.18) : 10])
      .nice(3)
      .range([innerHeight, 0]);

    const yComments = d3
      .scaleLinear()
      .domain([0, maxComments > 0 ? Math.ceil(maxComments * 1.25) : 5])
      .nice(3)
      .range([innerHeight, 0]);

    // Subtle horizontal gridlines aligned to Likes scale
    g.append('g')
      .selectAll('line')
      .data(yLikes.ticks(3))
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yLikes(d))
      .attr('y2', (d) => yLikes(d))
      .attr('stroke', 'currentColor')
      .attr('stroke-opacity', 0.1)
      .attr('stroke-dasharray', '2,3');

    // Left Y-axis (Likes)
    const leftAxisG = g.append('g').call(
      d3
        .axisLeft(yLikes)
        .ticks(3)
        .tickSize(0)
        .tickPadding(8)
        .tickFormat((v) => formatCount(Number(v)))
    );
    leftAxisG.select('.domain').remove();
    leftAxisG
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('opacity', 0.55)
      .style('font-size', '10px')
      .style('font-family', 'var(--font-mono)');

    // Right Y-axis (Comments)
    const rightAxisG = g
      .append('g')
      .attr('transform', `translate(${innerWidth},0)`)
      .call(
        d3
          .axisRight(yComments)
          .ticks(3)
          .tickSize(0)
          .tickPadding(8)
          .tickFormat((v) => formatCount(Number(v)))
      );
    rightAxisG.select('.domain').remove();
    rightAxisG
      .selectAll('text')
      .attr('fill', '#0095F6')
      .attr('opacity', 0.78)
      .style('font-size', '10px')
      .style('font-family', 'var(--font-mono)');

    // Bottom X-axis (Days)
    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(
        d3
          .axisBottom(x)
          .tickSize(0)
          .tickPadding(9)
          .tickFormat((key) => data.find((d) => d.key === key)?.label || '')
      );
    xAxisG.select('.domain').attr('stroke', 'currentColor').attr('stroke-opacity', 0.14);
    xAxisG
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('opacity', 0.65)
      .style('font-size', '11px')
      .style('font-weight', '500');

    // Interactive column hover zones
    const colWidth = innerWidth / data.length;
    g.selectAll<SVGRectElement, DailyEngagementPoint>('rect.hover-col')
      .data(data)
      .join('rect')
      .attr('class', 'hover-col')
      .attr('x', (d) => (x(d.key) ?? 0) - (colWidth - x.bandwidth()) / 2)
      .attr('y', 0)
      .attr('width', colWidth)
      .attr('height', innerHeight)
      .attr('rx', 6)
      .attr('fill', 'currentColor')
      .attr('fill-opacity', 0)
      .style('cursor', 'pointer')
      .on('mouseenter', function (_event, d) {
        d3.select(this).attr('fill-opacity', 0.05);
        const centerX = margin.left + (x(d.key) ?? 0) + x.bandwidth() / 2;
        const barY = yLikes(d.likes);
        const dotY = yComments(d.comments);
        setHovered({
          point: d,
          x: centerX,
          y: margin.top + Math.min(barY, dotY),
        });
      })
      .on('mouseleave', function () {
        d3.select(this).attr('fill-opacity', 0);
        setHovered(null);
      });

    // Likes Bars (#FF3040)
    const barW = Math.min(28, x.bandwidth());
    const barOffset = (x.bandwidth() - barW) / 2;

    g.selectAll<SVGRectElement, DailyEngagementPoint>('rect.likes-bar')
      .data(data)
      .join('rect')
      .attr('class', 'likes-bar')
      .attr('x', (d) => (x(d.key) ?? 0) + barOffset)
      .attr('width', barW)
      .attr('rx', Math.min(5, barW / 2))
      .attr('fill', '#FF3040')
      .attr('fill-opacity', (d) => (d.likes > 0 ? 0.85 : 0.15))
      .attr('y', innerHeight)
      .attr('height', 0)
      .style('pointer-events', 'none')
      .transition()
      .duration(400)
      .ease(d3.easeCubicOut)
      .attr('y', (d) =>
        d.likes > 0 ? Math.min(innerHeight - 3, yLikes(d.likes)) : innerHeight - 2
      )
      .attr('height', (d) =>
        d.likes > 0 ? Math.max(3, innerHeight - yLikes(d.likes)) : 2
      );

    // Comments Trend Line (#0095F6)
    const lineGen = d3
      .line<DailyEngagementPoint>()
      .x((d) => (x(d.key) ?? 0) + x.bandwidth() / 2)
      .y((d) => yComments(d.comments))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', '#0095F6')
      .attr('stroke-width', 2)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .attr('d', lineGen)
      .style('pointer-events', 'none');

    // Comments Nodes
    g.selectAll<SVGCircleElement, DailyEngagementPoint>('circle.comment-dot')
      .data(data)
      .join('circle')
      .attr('class', 'comment-dot')
      .attr('cx', (d) => (x(d.key) ?? 0) + x.bandwidth() / 2)
      .attr('cy', (d) => yComments(d.comments))
      .attr('r', 3.5)
      .attr('fill', '#0095F6')
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.5)
      .style('pointer-events', 'none');
  }, [data, containerWidth]);

  return (
    <section
      aria-label="7-day post engagement insights"
      className="mb-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 sm:p-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
            Engagement · Last 7 days
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#FF3040] shrink-0" aria-hidden="true" />
              <span className="font-semibold font-mono-num text-zinc-900 dark:text-zinc-100">
                {formatCount(totals.likes)}
              </span>{' '}
              likes
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 rounded-full bg-[#0095F6] shrink-0" aria-hidden="true" />
              <span className="font-semibold font-mono-num text-zinc-900 dark:text-zinc-100">
                {formatCount(totals.comments)}
              </span>{' '}
              comments
            </span>
          </div>
        </div>

        {/* Interactive Scope Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setScope('my_posts')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'my_posts'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            My Posts ({authoredPosts.length})
          </button>
          <button
            type="button"
            onClick={() => setScope('following')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'following'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Following Feed
          </button>
        </div>
      </div>

      {/* Responsive D3 Chart Canvas */}
      <div
        ref={wrapperRef}
        className="relative w-full text-zinc-900 dark:text-zinc-100"
      >
        <svg
          ref={svgRef}
          role="img"
          aria-label="Chart displaying likes and comments over the last 7 days"
          className="block w-full overflow-visible"
        />

        {/* Floating Interactive Tooltip */}
        {hovered && (
          <div
            style={{
              left: Math.min(Math.max(hovered.x, 78), containerWidth - 78),
              top: Math.max(2, hovered.y - 52),
            }}
            className="pointer-events-none absolute -translate-x-1/2 z-10 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 px-2.5 py-1.5 shadow-lg text-[11px] whitespace-nowrap"
          >
            <p className="font-semibold mb-0.5">{hovered.point.fullDate}</p>
            <div className="flex items-center gap-2.5 font-mono-num">
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF3040]" />
                {formatCount(hovered.point.likes)} likes
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0095F6]" />
                {formatCount(hovered.point.comments)} comments
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Inline Callout when My Posts has 0 posts yet */}
      {scope === 'my_posts' && authoredPosts.length === 0 && (
        <div className="mt-2 pt-2.5 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          <span>Publish a post to track your own 7-day likes and comments live.</span>
          <button
            type="button"
            onClick={onOpenCreate}
            className="font-semibold text-[#0095F6] hover:text-[#1877F2] whitespace-nowrap shrink-0"
          >
            Create post
          </button>
        </div>
      )}
    </section>
  );
};
