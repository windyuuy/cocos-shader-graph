"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const base_1 = require("../../base");
const globby_1 = __importDefault(require("globby"));
const path_1 = __importDefault(require("path"));
const shadergraph_1 = __importDefault(require("../../shadergraph"));
const SubGraphOutputNode_1 = __importDefault(require("./SubGraphOutputNode"));
const PropertyNode_1 = __importDefault(require("../input/PropertyNode"));
const type_1 = require("../../type");
class SubGraphNode extends base_1.ShaderNode {
    constructor(data) {
        super(data);
        this.nodes = [];
        this.nodeMap = new Map;
        this.properties = [];
        this.subgraphOutNode = null;
        this.concretePrecisionType = type_1.ConcretePrecisionType.Fixed;
        let name = this.data.m_Name;
        let subgraphPath = path_1.default.join(shadergraph_1.default.subgraphPath, `**/${name}.*`).replace(/\\/g, '/');
        let paths = globby_1.default.sync(subgraphPath);
        paths = paths.filter(p => path_1.default.extname(p).toLowerCase() === '.shadersubgraph');
        if (!paths[0]) {
            console.error(`Can not find sub graph with name [${name}]`);
            return;
        }
        let res = shadergraph_1.default.searchNodes(paths[0]);
        if (!res) {
            return;
        }
        let { properties, nodeMap, nodes, edges } = res;
        this.nodes = nodes;
        this.nodeMap = nodeMap;
        this.properties = properties;
        let subgraphOutNode = nodes.find(n => n instanceof SubGraphOutputNode_1.default);
        if (!subgraphOutNode) {
            console.error(`Can not find SubGraphOutputNode for [${name}]`);
            return;
        }
        this.subgraphOutNode = subgraphOutNode;
    }
    excahngeSubGraphOutNode(outputEdgeSlot) {
        var _a, _b;
        let outputNode = this;
        let outputSlot = this.slotsMap.get(outputEdgeSlot.id);
        let subgraphSlot = (_a = this.subgraphOutNode) === null || _a === void 0 ? void 0 : _a.getSlotWithSlotName(outputSlot === null || outputSlot === void 0 ? void 0 : outputSlot.displayName);
        if (subgraphSlot && subgraphSlot.connectSlot) {
            //@ts-ignore
            outputNode = subgraphSlot.connectSlot.node;
            outputEdgeSlot.id = subgraphSlot.connectSlot.id;
            //@ts-ignore
            outputEdgeSlot.nodeUuid = (_b = subgraphSlot.connectSlot.node) === null || _b === void 0 ? void 0 : _b.uuid;
            if (outputNode && subgraphSlot) {
                subgraphSlot.connectSlots.length = 0;
            }
        }
        return outputNode;
    }
    exchangeSubGraphInputNodes() {
        let inputSlots = this.inputSlots;
        let propertyNodes = this.nodes.filter(n => n instanceof PropertyNode_1.default);
        let existMap = {};
        propertyNodes = propertyNodes.filter(node => {
            if (existMap[node.uuid]) {
                return false;
            }
            existMap[node.uuid] = true;
            return true;
        });
        propertyNodes.forEach(node => {
            let propertySlot = node.outputSlots[0];
            let propertyName = propertySlot.displayName;
            let inputSlot = inputSlots.find(slot => slot.displayName === propertyName);
            if (inputSlot) {
                let outputSlot = inputSlot.connectSlot;
                if (outputSlot) {
                    propertySlot.connectSlots.forEach(inputSlotInSubGraph => {
                        var _a;
                        inputSlotInSubGraph.connectSlot = outputSlot;
                        outputSlot.connectSlots = outputSlot.connectSlots.filter(slot => slot === inputSlot);
                        if (outputSlot.node) {
                            (_a = inputSlotInSubGraph.node) === null || _a === void 0 ? void 0 : _a.addDependency(outputSlot.node);
                            //@ts-ignore
                            outputSlot.node.setPriority(inputSlotInSubGraph.node.priority + 1);
                        }
                    });
                    //@ts-ignore
                    inputSlot.connectSlot = null;
                }
                else {
                    propertySlot.connectSlots.forEach(inputSlotInSubGraph => {
                        var _a;
                        inputSlotInSubGraph.connectSlot = inputSlot;
                        // inputSlot.connectSlots.push(inputSlotInSubGraph);
                        if (inputSlot.node) {
                            (_a = inputSlotInSubGraph.node) === null || _a === void 0 ? void 0 : _a.addDependency(this);
                            //@ts-ignore
                            this.setPriority(inputSlotInSubGraph.node.priority + 1);
                        }
                    });
                }
            }
        });
    }
    generateCode() {
        let code = '';
        let inputSlots = this.inputSlots;
        for (let i = 0; i < inputSlots.length; i++) {
            // if (!inputSlots[i].connectSlot) continue;
            const defaultValue = inputSlots[i].defaultValue;
            // console.log("inputSlot:", inputSlots[i].displayName)
            if (defaultValue != undefined) {
                code += `${inputSlots[i].varDefine} = ${defaultValue}; // SubGraph DefaultValue\n`;
            }
        }
        return code;
    }
}
exports.default = SubGraphNode;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiU3ViR3JhcGhOb2RlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc291cmNlL3BhbmVsL29wZXJhdGlvbi9ub2Rlcy9zdWJncmFwaC9TdWJHcmFwaE5vZGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7QUFBQSxxQ0FBbUY7QUFDbkYsb0RBQTJCO0FBQzNCLGdEQUF1QjtBQUN2QixvRUFBNEM7QUFDNUMsOEVBQXNEO0FBQ3RELHlFQUFpRDtBQUNqRCxxQ0FBbUQ7QUFFbkQsTUFBcUIsWUFBYSxTQUFRLGlCQUFVO0lBU2hELFlBQVksSUFBSTtRQUNaLEtBQUssQ0FBQyxJQUFJLENBQUMsQ0FBQTtRQVRmLFVBQUssR0FBaUIsRUFBRSxDQUFBO1FBQ3hCLFlBQU8sR0FBNEIsSUFBSSxHQUFHLENBQUE7UUFDMUMsZUFBVSxHQUFvQixFQUFFLENBQUE7UUFFaEMsb0JBQWUsR0FBOEIsSUFBSSxDQUFDO1FBRWxELDBCQUFxQixHQUFHLDRCQUFxQixDQUFDLEtBQUssQ0FBQztRQUtoRCxJQUFJLElBQUksR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUM1QixJQUFJLFlBQVksR0FBRyxjQUFJLENBQUMsSUFBSSxDQUFDLHFCQUFXLENBQUMsWUFBWSxFQUFFLE1BQU0sSUFBSSxJQUFJLENBQUMsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxDQUFDO1FBQzNGLElBQUksS0FBSyxHQUFHLGdCQUFNLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxDQUFBO1FBQ3JDLEtBQUssR0FBRyxLQUFLLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsY0FBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsQ0FBQyxXQUFXLEVBQUUsS0FBSyxpQkFBaUIsQ0FBQyxDQUFBO1FBQzlFLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLEVBQUU7WUFDWCxPQUFPLENBQUMsS0FBSyxDQUFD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SSxJQUFJLEdBQUcsRUFBRSxDQUFDO1FBQ2QsSUFBSSxVQUFVLEdBQUcsSUFBSSxDQUFDLFVBQVUsQ0FBQztRQUNqQyxLQUFLLElBQUksQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDLEdBQUcsVUFBVSxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUUsRUFBRTtZQUN4Qyw0Q0FBNEM7WUFDNUMsTUFBTSxZQUFZLEdBQUcsVUFBVSxDQUFDLENBQUMsQ0FBQyxDQUFDLFlBQVksQ0FBQTtZQUMvQyx1REFBdUQ7WUFDdkQsSUFBSSxZQUFZLElBQUksU0FBUyxFQUFFO2dCQUMzQixJQUFJLElBQUksR0FBRyxVQUFVLENBQUMsQ0FBQyxDQUFDLENBQUMsU0FBUyxNQUFNLFlBQVksOEJBQThCLENBQUM7YUFDdEY7U0FDSjtRQUNELE9BQU8sSUFBSSxDQUFDO0lBQ2hCLENBQUM7Q0FDSjtBQWxJRCwrQkFrSUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBTaGFkZXJOb2RlLCBTaGFkZXJTbG90LCBTaGFkZXJQcm9wZXJ5LCBTaGFkZXJFZGdlU2xvdCB9IGZyb20gXCIuLi8uLi9iYXNlXCI7XG5pbXBvcnQgZ2xvYmJ5IGZyb20gJ2dsb2JieSdcbmltcG9ydCBwYXRoIGZyb20gJ3BhdGgnXG5pbXBvcnQgU2hhZGVyR3JhcGggZnJvbSBcIi4uLy4uL3NoYWRlcmdyYXBoXCI7XG5pbXBvcnQgU3ViR3JhcGhPdXRwdXROb2RlIGZyb20gXCIuL1N1YkdyYXBoT3V0cHV0Tm9kZVwiO1xuaW1wb3J0IFByb3BlcnR5Tm9kZSBmcm9tIFwiLi4vaW5wdXQvUHJvcGVydHlOb2RlXCI7XG5pbXBvcnQgeyBDb25jcmV0ZVByZWNpc2lvblR5cGUgfSBmcm9tIFwiLi4vLi4vdHlwZVwiO1xuXG5leHBvcnQgZGVmYXVsdCBjbGFzcyBTdWJHcmFwaE5vZGUgZXh0ZW5kcyBTaGFkZXJOb2RlIHtcbiAgICBub2RlczogU2hhZGVyTm9kZVtdID0gW11cbiAgICBub2RlTWFwOiBNYXA8c3RyaW5nLCBTaGFkZXJOb2RlPiA9IG5ldyBNYXBcbiAgICBwcm9wZXJ0aWVzOiBTaGFkZXJQcm9wZXJ5W10gPSBbXVxuXG4gICAgc3ViZ3JhcGhPdXROb2RlOiBTdWJHcmFwaE91dHB1dE5vZGUgfCBudWxsID0gbnVsbDtcblxuICAgIGNvbmNyZXRlUHJlY2lzaW9uVHlwZSA9IENvbmNyZXRlUHJlY2lzaW9uVHlwZS5GaXhlZDtcblxuICAgIGNvbnN0cnVjdG9yKGRhdGEpIHtcbiAgICAgICAgc3VwZXIoZGF0YSlcblxuICAgICAgICBsZXQgbmFtZSA9IHRoaXMuZGF0YS5tX05hbWU7XG4gICAgICAgIGxldCBzdWJncmFwaFBhdGggPSBwYXRoLmpvaW4oU2hhZGVyR3JhcGguc3ViZ3JhcGhQYXRoLCBgKiovJHtuYW1lfS4qYCkucmVwbGFjZSgvXFxcXC9nLCAnLycpO1xuICAgICAgICBsZXQgcGF0aHMgPSBnbG9iYnkuc3luYyhzdWJncmFwaFBhdGgpXG4gICAgICAgIHBhdGhzID0gcGF0aHMuZmlsdGVyKHAgPT4gcGF0aC5leHRuYW1lKHApLnRvTG93ZXJDYXNlKCkgPT09ICcuc2hhZGVyc3ViZ3JhcGgnKVxuICAgICAgICBpZiAoIXBhdGhzWzBdKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGBDYW4gbm90IGZpbmQgc3ViIGdyYXBoIHdpdGggbmFtZSBbJHtuYW1lfV1gKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IHJlcyA9IFNoYWRlckdyYXBoLnNlYXJjaE5vZGVzKHBhdGhzWzBdKTtcbiAgICAgICAgaWYgKCFyZXMpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCB7IHByb3BlcnRpZXMsIG5vZGVNYXAsIG5vZGVzLCBlZGdlcyB9ID0gcmVzO1xuXG4gICAgICAgIHRoaXMubm9kZXMgPSBub2RlcztcbiAgICAgICAgdGhpcy5ub2RlTWFwID0gbm9kZU1hcDtcbiAgICAgICAgdGhpcy5wcm9wZXJ0aWVzID0gcHJvcGVydGllcztcblxuICAgICAgICBsZXQgc3ViZ3JhcGhPdXROb2RlID0gbm9kZXMuZmluZChuID0+IG4gaW5zdGFuY2VvZiBTdWJHcmFwaE91dHB1dE5vZGUpXG4gICAgICAgIGlmICghc3ViZ3JhcGhPdXROb2RlKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKGBDYW4gbm90IGZpbmQgU3ViR3JhcGhPdXRwdXROb2RlIGZvciBbJHtuYW1lfV1gKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5zdWJncmFwaE91dE5vZGUgPSBzdWJncmFwaE91dE5vZGU7XG5cbiAgICB9XG5cbiAgICBleGNhaG5nZVN1YkdyYXBoT3V0Tm9kZShvdXRwdXRFZGdlU2xvdDogU2hhZGVyRWRnZVNsb3QpIHtcbiAgICAgICAgbGV0IG91dHB1dE5vZGUgPSB0aGlzIGFzIFNoYWRlck5vZGU7XG5cbiAgICAgICAgbGV0IG91dHB1dFNsb3QgPSB0aGlzLnNsb3RzTWFwLmdldChvdXRwdXRFZGdlU2xvdC5pZCk7XG4gICAgICAgIGxldCBzdWJncmFwaFNsb3QgPSB0aGlzLnN1YmdyYXBoT3V0Tm9kZT8uZ2V0U2xvdFdpdGhTbG90TmFtZShvdXRwdXRTbG90Py5kaXNwbGF5TmFtZSk7XG5cbiAgICAgICAgaWYgKHN1YmdyYXBoU2xvdCAmJiBzdWJncmFwaFNsb3QuY29ubmVjdFNsb3QpIHtcbiAgICAgICAgICAgIC8vQHRzLWlnbm9yZVxuICAgICAgICAgICAgb3V0cHV0Tm9kZSA9IHN1YmdyYXBoU2xvdC5jb25uZWN0U2xvdC5ub2RlO1xuICAgICAgICAgICAgb3V0cHV0RWRnZVNsb3QuaWQgPSBzdWJncmFwaFNsb3QuY29ubmVjdFNsb3QuaWQ7XG4gICAgICAgICAgICAvL0B0cy1pZ25vcmVcbiAgICAgICAgICAgIG91dHB1dEVkZ2VTbG90Lm5vZGVVdWlkID0gc3ViZ3JhcGhTbG90LmNvbm5lY3RTbG90Lm5vZGU/LnV1aWQ7XG4gICAgICAgICAgICBpZiAob3V0cHV0Tm9kZSAmJiBzdWJncmFwaFNsb3QpIHtcbiAgICAgICAgICAgICAgICBzdWJncmFwaFNsb3QuY29ubmVjdFNsb3RzLmxlbmd0aCA9IDA7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gb3V0cHV0Tm9kZTtcbiAgICB9XG5cbiAgICBleGNoYW5nZVN1YkdyYXBoSW5wdXROb2RlcygpIHtcbiAgICAgICAgbGV0IGlucHV0U2xvdHMgPSB0aGlzLmlucHV0U2xvdHM7XG5cbiAgICAgICAgbGV0IHByb3BlcnR5Tm9kZXMgPSB0aGlzLm5vZGVzLmZpbHRlcihuID0+IG4gaW5zdGFuY2VvZiBQcm9wZXJ0eU5vZGUpO1xuXG4gICAgICAgIGxldCBleGlzdE1hcDogeyBba2V5OiBzdHJpbmddOiBib29sZWFuIH0gPSB7fVxuXG4gICAgICAgIHByb3BlcnR5Tm9kZXMgPSBwcm9wZXJ0eU5vZGVzLmZpbHRlcihub2RlID0+IHtcbiAgICAgICAgICAgIGlmIChleGlzdE1hcFtub2RlLnV1aWRdKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBleGlzdE1hcFtub2RlLnV1aWRdID0gdHJ1ZVxuICAgICAgICAgICAgcmV0dXJuIHRydWVcbiAgICAgICAgfSlcbiAgICAgICAgcHJvcGVydHlOb2Rlcy5mb3JFYWNoKG5vZGUgPT4ge1xuICAgICAgICAgICAgbGV0IHByb3BlcnR5U2xvdCA9IG5vZGUub3V0cHV0U2xvdHNbMF07XG4gICAgICAgICAgICBsZXQgcHJvcGVydHlOYW1lID0gcHJvcGVydHlTbG90LmRpc3BsYXlOYW1lO1xuXG4gICAgICAgICAgICBsZXQgaW5wdXRTbG90ID0gaW5wdXRTbG90cy5maW5kKHNsb3QgPT4gc2xvdC5kaXNwbGF5TmFtZSA9PT0gcHJvcGVydHlOYW1lKTtcblxuICAgICAgICAgICAgaWYgKGlucHV0U2xvdCkge1xuICAgICAgICAgICAgICAgIGxldCBvdXRwdXRTbG90ID0gaW5wdXRTbG90LmNvbm5lY3RTbG90O1xuICAgICAgICAgICAgICAgIGlmIChvdXRwdXRTbG90KSB7XG4gICAgICAgICAgICAgICAgICAgIHByb3BlcnR5U2xvdC5jb25uZWN0U2xvdHMuZm9yRWFjaChpbnB1dFNsb3RJblN1YkdyYXBoID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlucHV0U2xvdEluU3ViR3JhcGguY29ubmVjdFNsb3QgPSBvdXRwdXRTbG90O1xuICAgICAgICAgICAgICAgICAgICAgICAgb3V0cHV0U2xvdC5jb25uZWN0U2xvdHMgPSBvdXRwdXRTbG90LmNvbm5lY3RTbG90cy5maWx0ZXIoc2xvdCA9PiBzbG90ID09PSBpbnB1dFNsb3QpO1xuXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAob3V0cHV0U2xvdC5ub2RlKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaW5wdXRTbG90SW5TdWJHcmFwaC5ub2RlPy5hZGREZXBlbmRlbmN5KG91dHB1dFNsb3Qubm9kZSk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLy9AdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgb3V0cHV0U2xvdC5ub2RlLnNldFByaW9yaXR5KGlucHV0U2xvdEluU3ViR3JhcGgubm9kZS5wcmlvcml0eSArIDEpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9KVxuXG4gICAgICAgICAgICAgICAgICAgIC8vQHRzLWlnbm9yZVxuICAgICAgICAgICAgICAgICAgICBpbnB1dFNsb3QuY29ubmVjdFNsb3QgPSBudWxsO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgcHJvcGVydHlTbG90LmNvbm5lY3RTbG90cy5mb3JFYWNoKGlucHV0U2xvdEluU3ViR3JhcGggPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgaW5wdXRTbG90SW5TdWJHcmFwaC5jb25uZWN0U2xvdCA9IGlucHV0U2xvdCE7XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBpbnB1dFNsb3QuY29ubmVjdFNsb3RzLnB1c2goaW5wdXRTbG90SW5TdWJHcmFwaCk7XG5cbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChpbnB1dFNsb3QhLm5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpbnB1dFNsb3RJblN1YkdyYXBoLm5vZGU/LmFkZERlcGVuZGVuY3kodGhpcyk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLy9AdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5zZXRQcmlvcml0eShpbnB1dFNsb3RJblN1YkdyYXBoLm5vZGUucHJpb3JpdHkgKyAxKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG5cbiAgICAgICAgfSlcbiAgICB9XG5cbiAgICBnZW5lcmF0ZUNvZGUoKSB7XG4gICAgICAgIGxldCBjb2RlID0gJyc7XG4gICAgICAgIGxldCBpbnB1dFNsb3RzID0gdGhpcy5pbnB1dFNsb3RzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGlucHV0U2xvdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIC8vIGlmICghaW5wdXRTbG90c1tpXS5jb25uZWN0U2xvdCkgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBkZWZhdWx0VmFsdWUgPSBpbnB1dFNsb3RzW2ldLmRlZmF1bHRWYWx1ZVxuICAgICAgICAgICAgLy8gY29uc29sZS5sb2coXCJpbnB1dFNsb3Q6XCIsIGlucHV0U2xvdHNbaV0uZGlzcGxheU5hbWUpXG4gICAgICAgICAgICBpZiAoZGVmYXVsdFZhbHVlICE9IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGNvZGUgKz0gYCR7aW5wdXRTbG90c1tpXS52YXJEZWZpbmV9ID0gJHtkZWZhdWx0VmFsdWV9OyAvLyBTdWJHcmFwaCBEZWZhdWx0VmFsdWVcXG5gO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBjb2RlO1xuICAgIH1cbn1cbiJdfQ==