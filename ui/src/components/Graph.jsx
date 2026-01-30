import React, { useRef, useEffect } from 'react';
import CytoscapeComponent from 'react-cytoscapejs';

const GraphComponent = ({ data = [], highlightedNodes = [] }) => {
    const cyRef = useRef(null);

    useEffect(() => {
        if (cyRef.current) {
            // Fit graph to container after elements change
            setTimeout(() => {
                if (cyRef.current) {
                    cyRef.current.fit(null, 50); // Fit with 50px padding
                }
            }, 100);
        }
    }, [data]);

    useEffect(() => {
        if (cyRef.current && highlightedNodes.length > 0) {
            const cy = cyRef.current;
            cy.elements().removeClass('highlighted');
            highlightedNodes.forEach(nodeId => {
                cy.$(`#${nodeId}`).addClass('highlighted');
                cy.$(`#${nodeId}`).neighborhood().addClass('highlighted');
            });
        } else if (cyRef.current) {
            cyRef.current.elements().removeClass('highlighted');
        }
    }, [highlightedNodes]);

    // Transform backend data to Cytoscape elements
    const elements = data.map((edge, index) => {
        const edgeData = {
            source: edge.source,
            target: edge.target,
            label: edge.label,
            confidence: edge.confidence || 1.0,
            style: edge.style || 'solid',
            threat_level: edge.threat_level || null
        };
        
        return [
            { data: { id: edge.source, label: edge.source } },
            { data: { id: edge.target, label: edge.target } },
            { 
                data: edgeData,
                classes: [
                    edge.style === 'dashed' ? 'lstm-prediction' : '',
                    edge.style === 'dotted' ? 'lstm-correlation' : '',
                    edge.label === 'CLASSIFIED_AS' ? 'threat-edge' : '',
                    edge.label === 'LSTM_PREDICTS' ? 'prediction-edge' : ''
                ].filter(c => c).join(' ')
            }
        ];
    }).flat();

    // Remove duplicates
    const uniqueElements = [];
    const map = new Map();
    for (const item of elements) {
        if (!map.has(item.data.id || (item.data.source + item.data.target))) {
            map.set(item.data.id || (item.data.source + item.data.target), true);
            uniqueElements.push(item);
        }
    }

    const layout = { 
        name: 'cose', 
        animate: true,
        nodeRepulsion: 8000,
        idealEdgeLength: 100,
        edgeElasticity: 100,
        fit: true,
        padding: 50
    };

    const style = [
        {
            selector: 'node',
            style: {
                'background-color': '#4a9eff',
                'label': 'data(label)',
                'color': '#fff',
                'text-valign': 'center',
                'text-halign': 'center',
                'font-size': '10px',
                'font-weight': 'bold',
                'width': 50,
                'height': 50,
                'text-wrap': 'wrap',
                'text-max-width': '80px',
                'transition-property': 'background-color, width, height',
                'transition-duration': '0.3s'
            }
        },
        {
            selector: 'node[id*="THREAT_"]',
            style: {
                'background-color': '#ef4444',
                'shape': 'diamond',
                'width': 40,
                'height': 40
            }
        },
        {
            selector: 'node[id*="_FUTURE"]',
            style: {
                'background-color': '#8b5cf6',
                'shape': 'octagon',
                'width': 35,
                'height': 35,
                'border-width': 2,
                'border-color': '#c4b5fd',
                'border-style': 'dashed'
            }
        },
        {
            selector: 'edge',
            style: {
                'width': 2,
                'line-color': '#627d98',
                'target-arrow-color': '#627d98',
                'target-arrow-shape': 'triangle',
                'curve-style': 'bezier',
                'label': 'data(label)',
                'color': '#9cb3c9',
                'font-size': '8px',
                'text-rotation': 'autorotate',
                'text-background-color': '#1a2332',
                'text-background-opacity': 0.8,
                'text-background-padding': '3px'
            }
        },
        {
            selector: '.lstm-prediction',
            style: {
                'line-style': 'dashed',
                'line-dash-pattern': [6, 3],
                'line-color': '#8b5cf6',
                'target-arrow-color': '#8b5cf6',
                'width': 3,
                'opacity': 0.8
            }
        },
        {
            selector: '.lstm-correlation',
            style: {
                'line-style': 'dotted',
                'line-color': '#f59e0b',
                'target-arrow-color': '#f59e0b',
                'width': 2,
                'opacity': 0.6
            }
        },
        {
            selector: '.threat-edge',
            style: {
                'line-color': '#ef4444',
                'target-arrow-color': '#ef4444',
                'width': 3
            }
        },
        {
            selector: '.prediction-edge',
            style: {
                'line-color': '#3b82f6',
                'target-arrow-color': '#3b82f6',
                'line-style': 'dashed',
                'width': 2.5
            }
        },
        {
            selector: '.highlighted',
            style: {
                'background-color': '#e12d39',
                'line-color': '#e12d39',
                'target-arrow-color': '#e12d39',
                'width': 4,
                'font-size': '12px'
            }
        }
    ];

    return (
        <div className="h-full w-full rounded-lg overflow-hidden shadow-lg border border-military-700 bg-military-900">
            {uniqueElements.length > 0 ? (
                <CytoscapeComponent
                    elements={uniqueElements}
                    style={{ width: '100%', height: '100%' }}
                    layout={layout}
                    stylesheet={style}
                    cy={(cy) => { 
                        cyRef.current = cy;
                        // Auto-fit on initialization
                        cy.ready(() => {
                            cy.fit(null, 50);
                        });
                    }}
                    minZoom={0.5}
                    maxZoom={2}
                />
            ) : (
                <div className="flex items-center justify-center h-full text-military-500 text-sm">
                    No graph data available
                </div>
            )}
        </div>
    );
};

export default GraphComponent;
