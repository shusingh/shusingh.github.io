import type { ReactNode } from 'react';

import { ExpandButton } from '@/features/reading/ExpandButton';
import { useScrollRegion } from '@/lib/useScrollRegion';

import { DIAGRAM_STRINGS as N } from './constants';
import styles from './MdxDiagrams.module.css';

/*
 * Diagram components used inside the MDX case studies and essays.
 */

/** A diagram's frame. `name` is built from the diagram's own labels and names it when there is no caption. */
function Figure({ children, caption, name, wide }: { children: ReactNode; caption?: string; name: string; wide?: boolean }) {
  const label = caption || name || N.fallback;
  const { ref, regionProps } = useScrollRegion<HTMLDivElement>(label);
  return (
    <figure className={`${styles.figure} ${wide ? styles.wide : ''}`}>
      <div ref={ref} className={styles.plate} {...regionProps}>
        {children}
      </div>
      {/* Drawn again in the viewer, on the same plate, at its full width here including any part scrolled out of view. */}
      <ExpandButton
        name={label}
        placement="caption"
        describe={() => {
          const plate = ref.current;
          if (!plate) return null;
          const width = plate.scrollWidth + plate.offsetWidth - plate.clientWidth;
          return { kind: 'node', node: children, caption: caption ?? '', name: label, width, frameClass: styles.plate };
        }}
      />
      {caption ? <figcaption className={styles.caption}>{caption}</figcaption> : null}
    </figure>
  );
}

function Arrow({ vertical }: { vertical?: boolean }) {
  return (
    <span className={`${styles.arrow} ${vertical ? styles.arrowDown : ''}`}>
      <span className="visually-hidden">to</span>
      <svg viewBox="0 0 24 10" aria-hidden="true">
        <path d="M1 5h20M17 1.5 21 5l-4 3.5" />
      </svg>
    </span>
  );
}

export interface FlowDiagramProps {
  nodes: string[];
  direction?: 'horizontal' | 'vertical';
  caption?: string;
}

export function FlowDiagram({ nodes, direction = 'horizontal', caption }: FlowDiagramProps) {
  return (
    <Figure caption={caption} name={N.path(nodes)}>
      {/* Each arrow travels with the node after it, so a wrapped line never ends on an arrow. */}
      <div className={styles.flow} data-direction={direction}>
        {nodes.map((node, index) =>
          index === 0 ? (
            <span key={`${node}-${index}`} className={styles.node}>
              {node}
            </span>
          ) : (
            <span key={`${node}-${index}`} className={styles.step}>
              <Arrow vertical={direction === 'vertical'} />
              <span className={styles.node}>{node}</span>
            </span>
          )
        )}
      </div>
    </Figure>
  );
}

export interface LoopDiagramProps {
  steps: string[];
  decision: string;
  yes: string;
  no: string;
  caption?: string;
}

export function LoopDiagram({ steps, decision, yes, no, caption }: LoopDiagramProps) {
  return (
    <Figure caption={caption} name={N.loop(steps, decision)}>
      <div className={styles.loop}>
        <ol className={styles.loopSteps}>
          {steps.map((step, index) => (
            <li className={styles.loopStep} key={`${step}-${index}`}>
              <span className={styles.stepNumber}>{index + 1}</span>
              <span className={styles.stepText}>{step}</span>
            </li>
          ))}
        </ol>
        <div className={styles.decision}>
          <p className={styles.decisionTitle}>{decision}</p>
          <p className={styles.branch}>
            <span className={styles.branchKey}>yes</span>
            {yes}
          </p>
          <p className={styles.branch}>
            <span className={`${styles.branchKey} ${styles.branchNo}`}>no</span>
            {no}
          </p>
        </div>
      </div>
    </Figure>
  );
}

export interface HubItem {
  title: string;
  body?: string;
}

export interface HubDiagramProps {
  left: HubItem;
  center: string;
  right: HubItem[];
  caption?: string;
}

export function HubDiagram({ left, center, right, caption }: HubDiagramProps) {
  return (
    <Figure caption={caption} name={N.path([left.title, center, N.list(right.map((item) => item.title))])}>
      <div className={styles.hub}>
        <div className={styles.hubItem}>
          <p className={styles.itemTitle}>{left.title}</p>
          {left.body ? <p className={styles.itemBody}>{left.body}</p> : null}
        </div>
        <Arrow />
        <div className={styles.hubCenter}>{center}</div>
        <Arrow />
        <ul className={styles.hubList}>
          {right.map((item) => (
            <li className={styles.hubItem} key={item.title}>
              <p className={styles.itemTitle}>{item.title}</p>
              {item.body ? <p className={styles.itemBody}>{item.body}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </Figure>
  );
}

export interface SequenceEvent {
  side: 'left' | 'right';
  label: string;
}

export interface SequenceDiagramProps {
  leftTitle: string;
  rightTitle: string;
  events: SequenceEvent[];
  caption?: string;
}

export function SequenceDiagram({ leftTitle, rightTitle, events, caption }: SequenceDiagramProps) {
  return (
    <Figure caption={caption} name={N.pair(leftTitle, rightTitle)}>
      <div className={styles.sequence}>
        <p className={styles.laneTitle}>{leftTitle}</p>
        <p className={`${styles.laneTitle} ${styles.laneRight}`}>{rightTitle}</p>
        <ol className={styles.events}>
          {events.map((event, index) => (
            <li className={styles.event} data-side={event.side} key={`${event.label}-${index}`}>
              <span className={styles.eventIndex}>{index + 1}</span>
              <span className={styles.eventLabel}>
                <span className="visually-hidden">{event.side === 'left' ? leftTitle : rightTitle}: </span>
                {event.label}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Figure>
  );
}

export interface LayerGroup {
  title: string;
  items: string[];
}

export interface LayerDiagramProps {
  groups: LayerGroup[];
  caption?: string;
}

export function LayerDiagram({ groups, caption }: LayerDiagramProps) {
  return (
    <Figure caption={caption} name={N.list(groups.map((group) => group.title))}>
      <div className={styles.layers}>
        {groups.map((group) => (
          <div className={styles.layer} key={group.title}>
            <p className={styles.layerTitle}>{group.title}</p>
            <ul className={styles.chips}>
              {group.items.map((item) => (
                <li className={styles.chip} key={item}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Figure>
  );
}

export interface ComparisonColumn {
  title: string;
  eyebrow?: string;
  items: string[];
}

export interface ComparisonDiagramProps {
  left: ComparisonColumn;
  right: ComparisonColumn;
  caption?: string;
}

export function ComparisonDiagram({ left, right, caption }: ComparisonDiagramProps) {
  return (
    <Figure caption={caption} name={N.pair(left.title, right.title)}>
      <div className={styles.comparison}>
        {[left, right].map((column, index) => (
          <div className={styles.column} data-emphasis={index === 1 ? 'strong' : 'muted'} key={column.title}>
            {column.eyebrow ? <p className={styles.columnEyebrow}>{column.eyebrow}</p> : null}
            <p className={styles.columnTitle}>{column.title}</p>
            <ul className={styles.columnItems}>
              {column.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Figure>
  );
}

export interface TimelineStep {
  title: string;
  body: string;
}

export interface TimelineDiagramProps {
  steps: TimelineStep[];
  caption?: string;
}

export function TimelineDiagram({ steps, caption }: TimelineDiagramProps) {
  return (
    <Figure caption={caption} name={N.path(steps.map((step) => step.title))}>
      <ol className={styles.timeline}>
        {steps.map((step, index) => (
          <li className={styles.timelineStep} key={step.title}>
            <span className={styles.stepNumber}>{index + 1}</span>
            <div>
              <p className={styles.timelineTitle}>{step.title}</p>
              <p className={styles.timelineBody}>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Figure>
  );
}

export interface InterfaceSurfaceDiagramProps {
  title: string;
  statusItems: string[];
  workspaceTitle: string;
  workspaceItems: string[];
  evidenceItems: string[];
  actions: string[];
  caption?: string;
}

export function InterfaceSurfaceDiagram({ title, statusItems, workspaceTitle, workspaceItems, evidenceItems, actions, caption }: InterfaceSurfaceDiagramProps) {
  return (
    <Figure caption={caption} name={title} wide>
      <div className={styles.surface}>
        <div className={styles.surfaceBar}>
          <span className={styles.dot} />
          <span className={styles.dot} />
          <span className={styles.dot} />
          <strong>{title}</strong>
        </div>
        <div className={styles.surfaceGrid}>
          <div className={styles.pane}>
            <p className={styles.paneLabel}>Status</p>
            <ol className={styles.statusList}>
              {statusItems.map((item, index) => (
                <li key={item}>
                  <span className={styles.stepNumber}>{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className={styles.pane}>
            <p className={styles.paneLabel}>{workspaceTitle}</p>
            {workspaceItems.map((item) => (
              <p className={styles.line} key={item}>
                {item}
              </p>
            ))}
            <div className={styles.actions}>
              {actions.map((action) => (
                <span className={styles.action} key={action}>
                  {action}
                </span>
              ))}
            </div>
          </div>
          <div className={styles.pane}>
            <p className={styles.paneLabel}>Evidence</p>
            {evidenceItems.map((item) => (
              <p className={styles.citation} key={item}>
                {item}
              </p>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}
