import { useEffect, useRef, useMemo } from "react";
import { ChessComGame } from "@/types/chess";
import { MoveTreeBuilder } from "@/utils/moveTreeBuilder";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import * as d3 from "d3";

interface MoveTreeProps {
  games: ChessComGame[];
  maxDepth?: number;
  minFrequency?: number;
}

export default function MoveTree({
  games,
  maxDepth = 12,
  minFrequency = 0.05,
}: MoveTreeProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  const treeData = useMemo(() => {
    const tree = MoveTreeBuilder.buildMoveTree(games, maxDepth);
    return MoveTreeBuilder.pruneTree(tree, minFrequency);
  }, [games, maxDepth, minFrequency]);

  useEffect(() => {
    if (
      !svgRef.current ||
      !treeData.children ||
      treeData.children.length === 0
    ) {
      return;
    }

    // Clear previous content
    d3.select(svgRef.current).selectAll("*").remove();

    const width = 1200;
    const height = 800;
    const margin = { top: 20, right: 120, bottom: 20, left: 120 };

    const svg = d3
      .select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", [0, 0, width, height])
      .style("font", "10px sans-serif")
      .style("user-select", "none");

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Create tree layout
    const treeLayout = d3
      .tree()
      .size([
        height - margin.top - margin.bottom,
        width - margin.left - margin.right,
      ]);

    const root = d3.hierarchy<any>(treeData);
    const treeNodes = treeLayout(root);

    // Add links
    g.selectAll(".link")
      .data(treeNodes.links())
      .join("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", "var(--border)")
      .attr("stroke-opacity", (d: any) => {
        const frequency = d.target.data.attributes?.frequency || 0;
        return 0.2 + frequency * 0.8;
      })
      .attr("stroke-width", (d: any) => {
        const frequency = d.target.data.attributes?.frequency || 0;
        return 1 + frequency * 4;
      })
      .attr(
        "d",
        d3
          .linkHorizontal()
          .x((d: any) => d.y)
          .y((d: any) => d.x) as any
      );

    // Add nodes
    const node = g
      .selectAll(".node")
      .data(treeNodes.descendants())
      .join("g")
      .attr("class", "node")
      .attr("transform", (d: any) => `translate(${d.y},${d.x})`);

    node
      .append("circle")
      .attr("r", (d: any) => {
        const frequency = d.data.attributes?.frequency || 1;
        return 3 + frequency * 7;
      })
      .attr("fill", "var(--primary)")
      .attr("fill-opacity", (d: any) => {
        const frequency = d.data.attributes?.frequency || 0;
        return 0.3 + frequency * 0.7;
      })
      .attr("stroke", "var(--primary)")
      .attr("stroke-width", 2);

    node
      .append("text")
      .attr("dy", "0.31em")
      .attr("x", (d: any) => (d.children ? -12 : 12))
      .attr("text-anchor", (d: any) => (d.children ? "end" : "start"))
      .attr("fill", "var(--foreground)")
      .attr("font-size", (d: any) => {
        const frequency = d.data.attributes?.frequency || 0;
        return 8 + frequency * 4;
      })
      .text((d: any) => {
        const move = d.data.move || d.data.name;
        const count = d.data.count;
        return `${move} (${count})`;
      })
      .clone(true)
      .lower()
      .attr("stroke", "var(--background)")
      .attr("stroke-width", 3);
  }, [treeData]);

  if (!treeData.children || treeData.children.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Move Tree</CardTitle>
          <CardDescription>Not enough data to show the tree</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Move Tree</CardTitle>
        <CardDescription>
          Visualization of the most frequent moves. Thickness and opacity
          indicate frequency.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <svg ref={svgRef}></svg>
        </div>
        <div className="mt-4 text-xs text-muted-foreground">
          <p>
            Showing moves with a minimum frequency of{" "}
            {(minFrequency * 100).toFixed(0)}% up to depth {maxDepth}.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
