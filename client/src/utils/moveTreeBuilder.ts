import { Chess } from 'chess.js';
import { ChessComGame, MoveTreeNode } from '@/types/chess';

export class MoveTreeBuilder {
  /**
   * Build a move tree from a list of games
   */
  static buildMoveTree(games: ChessComGame[], maxDepth: number = 15): MoveTreeNode {
    const root: MoveTreeNode = {
      name: 'Start',
      move: '',
      count: games.length,
      children: [],
      attributes: {
        frequency: 1,
      },
    };

    games.forEach(game => {
      const chess = new Chess();
      
      try {
        chess.loadPgn(game.pgn);
        const history = chess.history({ verbose: true });
        
        let currentNode = root;
        
        for (let i = 0; i < Math.min(history.length, maxDepth); i++) {
          const move = history[i];
          const moveSan = move.san;
          
          // Find or create child node
          let childNode = currentNode.children?.find(child => child.move === moveSan);
          
          if (!childNode) {
            childNode = {
              name: moveSan,
              move: moveSan,
              count: 0,
              children: [],
              attributes: {
                frequency: 0,
              },
            };
            
            if (!currentNode.children) {
              currentNode.children = [];
            }
            
            currentNode.children.push(childNode);
          }
          
          childNode.count++;
          
          currentNode = childNode;
        }
      } catch (error) {
        console.error('Error processing game for move tree:', error);
      }
    });

    // Calculate frequencies
    this.calculateFrequencies(root);

    // Sort children by count (descending)
    this.sortByCount(root);

    return root;
  }

  private static calculateFrequencies(node: MoveTreeNode): void {
    if (!node.children || node.children.length === 0) {
      return;
    }

    node.children.forEach(child => {
      child.attributes = {
        frequency: child.count / node.count,
      };
      
      this.calculateFrequencies(child);
    });
  }

  private static sortByCount(node: MoveTreeNode): void {
    if (!node.children || node.children.length === 0) {
      return;
    }

    node.children.sort((a, b) => b.count - a.count);

    node.children.forEach(child => {
      this.sortByCount(child);
    });
  }

  /**
   * Prune tree to only keep most common branches
   */
  static pruneTree(node: MoveTreeNode, minFrequency: number = 0.05): MoveTreeNode {
    if (!node.children || node.children.length === 0) {
      return node;
    }

    const prunedChildren = node.children
      .filter(child => (child.attributes?.frequency || 0) >= minFrequency)
      .map(child => this.pruneTree(child, minFrequency));

    return {
      ...node,
      children: prunedChildren.length > 0 ? prunedChildren : undefined,
    };
  }

  /**
   * Convert tree to D3 hierarchy format
   */
  static toD3Hierarchy(node: MoveTreeNode): any {
    return {
      name: node.name,
      value: node.count,
      frequency: node.attributes?.frequency || 1,
      children: node.children?.map(child => this.toD3Hierarchy(child)),
    };
  }
}
