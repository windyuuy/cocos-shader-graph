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
        console.log("klwjefkl");
    }
    generateCode() {
        let code = '';
        let inputSlots = this.inputSlots;
        for (let i = 0; i < inputSlots.length; i++) {
            // if (!inputSlots[i].connectSlot) continue;
            const defaultValue = inputSlots[i].defaultValue;
            console.log("inputSlot:", inputSlots[i].displayName);
            if (defaultValue != undefined) {
                code += `${inputSlots[i].varDefine} = ${defaultValue}; // SubGraph DefaultValue\n`;
            }
        }
        return code;
    }
}
exports.default = SubGraphNode;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiU3ViR3JhcGhOb2RlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc291cmNlL3BhbmVsL29wZXJhdGlvbi9ub2Rlcy9zdWJncmFwaC9TdWJHcmFwaE5vZGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7QUFBQSxxQ0FBbUY7QUFDbkYsb0RBQTJCO0FBQzNCLGdEQUF1QjtBQUN2QixvRUFBNEM7QUFDNUMsOEVBQXNEO0FBQ3RELHlFQUFpRDtBQUNqRCxxQ0FBbUQ7QUFFbkQsTUFBcUIsWUFBYSxTQUFRLGlCQUFVO0lBU2hELFlBQVksSUFBSTtRQUNaLEtBQUssQ0FBQyxJQUFJLENBQUMsQ0FBQTtRQVRmLFVBQUssR0FBaUIsRUFBRSxDQUFBO1FBQ3hCLFlBQU8sR0FBNEIsSUFBSSxHQUFHLENBQUE7UUFDMUMsZUFBVSxHQUFvQixFQUFFLENBQUE7UUFFaEMsb0JBQWUsR0FBOEIsSUFBSSxDQUFDO1FBRWxELDBCQUFxQixHQUFHLDRCQUFxQixDQUFDLEtBQUssQ0FBQztRQUtoRCxJQUFJLElBQUksR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUM1QixJQUFJLFlBQVksR0FBRyxjQUFJLENBQUMsSUFBSSxDQUFDLHFCQUFXLENBQUMsWUFBWSxFQUFFLE1BQU0sSUFBSSxJQUFJLENBQUMsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEdBQUcsQ0FBQyxDQUFDO1FBQzNGLElBQUksS0FBSyxHQUFHLGdCQUFNLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxDQUFBO1FBQ3JDLEtBQUssR0FBRyxLQUFLLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsY0FBSSxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsQ0FBQyxXQUFXLEVBQUUsS0FBSyxpQkFBaUIsQ0FBQyxDQUFBO1FBQzlFLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLEVBQUU7WUFDWCxPQUFPLENBQUMsS0FBSyxDQUFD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VSxDQUFDLENBQUE7SUFDM0IsQ0FBQztJQUVELFlBQVk7UUFDUixJQUFJLElBQUksR0FBRyxFQUFFLENBQUM7UUFDZCxJQUFJLFVBQVUsR0FBRyxJQUFJLENBQUMsVUFBVSxDQUFDO1FBQ2pDLEtBQUssSUFBSSxDQUFDLEdBQUcsQ0FBQyxFQUFFLENBQUMsR0FBRyxVQUFVLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxFQUFFO1lBQ3hDLDRDQUE0QztZQUM1QyxNQUFNLFlBQVksR0FBRyxVQUFVLENBQUMsQ0FBQyxDQUFDLENBQUMsWUFBWSxDQUFBO1lBQy9DLE9BQU8sQ0FBQyxHQUFHLENBQUMsWUFBWSxFQUFFLFVBQVUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxXQUFXLENBQUMsQ0FBQTtZQUNwRCxJQUFJLFlBQVksSUFBSSxTQUFTLEVBQUU7Z0JBQzNCLElBQUksSUFBSSxHQUFHLFVBQVUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxTQUFTLE1BQU0sWUFBWSw4QkFBOEIsQ0FBQzthQUN0RjtTQUNKO1FBQ0QsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztDQUNKO0FBcElELCtCQW9JQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IFNoYWRlck5vZGUsIFNoYWRlclNsb3QsIFNoYWRlclByb3BlcnksIFNoYWRlckVkZ2VTbG90IH0gZnJvbSBcIi4uLy4uL2Jhc2VcIjtcbmltcG9ydCBnbG9iYnkgZnJvbSAnZ2xvYmJ5J1xuaW1wb3J0IHBhdGggZnJvbSAncGF0aCdcbmltcG9ydCBTaGFkZXJHcmFwaCBmcm9tIFwiLi4vLi4vc2hhZGVyZ3JhcGhcIjtcbmltcG9ydCBTdWJHcmFwaE91dHB1dE5vZGUgZnJvbSBcIi4vU3ViR3JhcGhPdXRwdXROb2RlXCI7XG5pbXBvcnQgUHJvcGVydHlOb2RlIGZyb20gXCIuLi9pbnB1dC9Qcm9wZXJ0eU5vZGVcIjtcbmltcG9ydCB7IENvbmNyZXRlUHJlY2lzaW9uVHlwZSB9IGZyb20gXCIuLi8uLi90eXBlXCI7XG5cbmV4cG9ydCBkZWZhdWx0IGNsYXNzIFN1YkdyYXBoTm9kZSBleHRlbmRzIFNoYWRlck5vZGUge1xuICAgIG5vZGVzOiBTaGFkZXJOb2RlW10gPSBbXVxuICAgIG5vZGVNYXA6IE1hcDxzdHJpbmcsIFNoYWRlck5vZGU+ID0gbmV3IE1hcFxuICAgIHByb3BlcnRpZXM6IFNoYWRlclByb3BlcnlbXSA9IFtdXG5cbiAgICBzdWJncmFwaE91dE5vZGU6IFN1YkdyYXBoT3V0cHV0Tm9kZSB8IG51bGwgPSBudWxsO1xuXG4gICAgY29uY3JldGVQcmVjaXNpb25UeXBlID0gQ29uY3JldGVQcmVjaXNpb25UeXBlLkZpeGVkO1xuXG4gICAgY29uc3RydWN0b3IoZGF0YSkge1xuICAgICAgICBzdXBlcihkYXRhKVxuXG4gICAgICAgIGxldCBuYW1lID0gdGhpcy5kYXRhLm1fTmFtZTtcbiAgICAgICAgbGV0IHN1YmdyYXBoUGF0aCA9IHBhdGguam9pbihTaGFkZXJHcmFwaC5zdWJncmFwaFBhdGgsIGAqKi8ke25hbWV9LipgKS5yZXBsYWNlKC9cXFxcL2csICcvJyk7XG4gICAgICAgIGxldCBwYXRocyA9IGdsb2JieS5zeW5jKHN1YmdyYXBoUGF0aClcbiAgICAgICAgcGF0aHMgPSBwYXRocy5maWx0ZXIocCA9PiBwYXRoLmV4dG5hbWUocCkudG9Mb3dlckNhc2UoKSA9PT0gJy5zaGFkZXJzdWJncmFwaCcpXG4gICAgICAgIGlmICghcGF0aHNbMF0pIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYENhbiBub3QgZmluZCBzdWIgZ3JhcGggd2l0aCBuYW1lIFske25hbWV9XWApXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgcmVzID0gU2hhZGVyR3JhcGguc2VhcmNoTm9kZXMocGF0aHNbMF0pO1xuICAgICAgICBpZiAoIXJlcykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgbGV0IHsgcHJvcGVydGllcywgbm9kZU1hcCwgbm9kZXMsIGVkZ2VzIH0gPSByZXM7XG5cbiAgICAgICAgdGhpcy5ub2RlcyA9IG5vZGVzO1xuICAgICAgICB0aGlzLm5vZGVNYXAgPSBub2RlTWFwO1xuICAgICAgICB0aGlzLnByb3BlcnRpZXMgPSBwcm9wZXJ0aWVzO1xuXG4gICAgICAgIGxldCBzdWJncmFwaE91dE5vZGUgPSBub2Rlcy5maW5kKG4gPT4gbiBpbnN0YW5jZW9mIFN1YkdyYXBoT3V0cHV0Tm9kZSlcbiAgICAgICAgaWYgKCFzdWJncmFwaE91dE5vZGUpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYENhbiBub3QgZmluZCBTdWJHcmFwaE91dHB1dE5vZGUgZm9yIFske25hbWV9XWApXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLnN1YmdyYXBoT3V0Tm9kZSA9IHN1YmdyYXBoT3V0Tm9kZTtcblxuICAgIH1cblxuICAgIGV4Y2FobmdlU3ViR3JhcGhPdXROb2RlKG91dHB1dEVkZ2VTbG90OiBTaGFkZXJFZGdlU2xvdCkge1xuICAgICAgICBsZXQgb3V0cHV0Tm9kZSA9IHRoaXMgYXMgU2hhZGVyTm9kZTtcblxuICAgICAgICBsZXQgb3V0cHV0U2xvdCA9IHRoaXMuc2xvdHNNYXAuZ2V0KG91dHB1dEVkZ2VTbG90LmlkKTtcbiAgICAgICAgbGV0IHN1YmdyYXBoU2xvdCA9IHRoaXMuc3ViZ3JhcGhPdXROb2RlPy5nZXRTbG90V2l0aFNsb3ROYW1lKG91dHB1dFNsb3Q/LmRpc3BsYXlOYW1lKTtcblxuICAgICAgICBpZiAoc3ViZ3JhcGhTbG90ICYmIHN1YmdyYXBoU2xvdC5jb25uZWN0U2xvdCkge1xuICAgICAgICAgICAgLy9AdHMtaWdub3JlXG4gICAgICAgICAgICBvdXRwdXROb2RlID0gc3ViZ3JhcGhTbG90LmNvbm5lY3RTbG90Lm5vZGU7XG4gICAgICAgICAgICBvdXRwdXRFZGdlU2xvdC5pZCA9IHN1YmdyYXBoU2xvdC5jb25uZWN0U2xvdC5pZDtcbiAgICAgICAgICAgIC8vQHRzLWlnbm9yZVxuICAgICAgICAgICAgb3V0cHV0RWRnZVNsb3Qubm9kZVV1aWQgPSBzdWJncmFwaFNsb3QuY29ubmVjdFNsb3Qubm9kZT8udXVpZDtcbiAgICAgICAgICAgIGlmIChvdXRwdXROb2RlICYmIHN1YmdyYXBoU2xvdCkge1xuICAgICAgICAgICAgICAgIHN1YmdyYXBoU2xvdC5jb25uZWN0U2xvdHMubGVuZ3RoID0gMDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBvdXRwdXROb2RlO1xuICAgIH1cblxuICAgIGV4Y2hhbmdlU3ViR3JhcGhJbnB1dE5vZGVzKCkge1xuICAgICAgICBsZXQgaW5wdXRTbG90cyA9IHRoaXMuaW5wdXRTbG90cztcblxuICAgICAgICBsZXQgcHJvcGVydHlOb2RlcyA9IHRoaXMubm9kZXMuZmlsdGVyKG4gPT4gbiBpbnN0YW5jZW9mIFByb3BlcnR5Tm9kZSk7XG5cbiAgICAgICAgbGV0IGV4aXN0TWFwOiB7IFtrZXk6IHN0cmluZ106IGJvb2xlYW4gfSA9IHt9XG5cbiAgICAgICAgcHJvcGVydHlOb2RlcyA9IHByb3BlcnR5Tm9kZXMuZmlsdGVyKG5vZGUgPT4ge1xuICAgICAgICAgICAgaWYgKGV4aXN0TWFwW25vZGUudXVpZF0pIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2VcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGV4aXN0TWFwW25vZGUudXVpZF0gPSB0cnVlXG4gICAgICAgICAgICByZXR1cm4gdHJ1ZVxuICAgICAgICB9KVxuICAgICAgICBwcm9wZXJ0eU5vZGVzLmZvckVhY2gobm9kZSA9PiB7XG4gICAgICAgICAgICBsZXQgcHJvcGVydHlTbG90ID0gbm9kZS5vdXRwdXRTbG90c1swXTtcbiAgICAgICAgICAgIGxldCBwcm9wZXJ0eU5hbWUgPSBwcm9wZXJ0eVNsb3QuZGlzcGxheU5hbWU7XG5cbiAgICAgICAgICAgIGxldCBpbnB1dFNsb3QgPSBpbnB1dFNsb3RzLmZpbmQoc2xvdCA9PiBzbG90LmRpc3BsYXlOYW1lID09PSBwcm9wZXJ0eU5hbWUpO1xuXG4gICAgICAgICAgICBpZiAoaW5wdXRTbG90KSB7XG4gICAgICAgICAgICAgICAgbGV0IG91dHB1dFNsb3QgPSBpbnB1dFNsb3QuY29ubmVjdFNsb3Q7XG4gICAgICAgICAgICAgICAgaWYgKG91dHB1dFNsb3QpIHtcbiAgICAgICAgICAgICAgICAgICAgcHJvcGVydHlTbG90LmNvbm5lY3RTbG90cy5mb3JFYWNoKGlucHV0U2xvdEluU3ViR3JhcGggPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgaW5wdXRTbG90SW5TdWJHcmFwaC5jb25uZWN0U2xvdCA9IG91dHB1dFNsb3Q7XG4gICAgICAgICAgICAgICAgICAgICAgICBvdXRwdXRTbG90LmNvbm5lY3RTbG90cyA9IG91dHB1dFNsb3QuY29ubmVjdFNsb3RzLmZpbHRlcihzbG90ID0+IHNsb3QgPT09IGlucHV0U2xvdCk7XG5cbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChvdXRwdXRTbG90Lm5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpbnB1dFNsb3RJblN1YkdyYXBoLm5vZGU/LmFkZERlcGVuZGVuY3kob3V0cHV0U2xvdC5ub2RlKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAvL0B0cy1pZ25vcmVcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBvdXRwdXRTbG90Lm5vZGUuc2V0UHJpb3JpdHkoaW5wdXRTbG90SW5TdWJHcmFwaC5ub2RlLnByaW9yaXR5ICsgMSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH0pXG5cbiAgICAgICAgICAgICAgICAgICAgLy9AdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgIGlucHV0U2xvdC5jb25uZWN0U2xvdCA9IG51bGw7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBwcm9wZXJ0eVNsb3QuY29ubmVjdFNsb3RzLmZvckVhY2goaW5wdXRTbG90SW5TdWJHcmFwaCA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpbnB1dFNsb3RJblN1YkdyYXBoLmNvbm5lY3RTbG90ID0gaW5wdXRTbG90O1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8gaW5wdXRTbG90LmNvbm5lY3RTbG90cy5wdXNoKGlucHV0U2xvdEluU3ViR3JhcGgpO1xuXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoaW5wdXRTbG90Lm5vZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpbnB1dFNsb3RJblN1YkdyYXBoLm5vZGU/LmFkZERlcGVuZGVuY3kodGhpcyk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLy9AdHMtaWdub3JlXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5zZXRQcmlvcml0eShpbnB1dFNsb3RJblN1YkdyYXBoLm5vZGUucHJpb3JpdHkgKyAxKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG5cbiAgICAgICAgfSlcblxuICAgICAgICBjb25zb2xlLmxvZyhcImtsd2plZmtsXCIpXG4gICAgfVxuXG4gICAgZ2VuZXJhdGVDb2RlKCkge1xuICAgICAgICBsZXQgY29kZSA9ICcnO1xuICAgICAgICBsZXQgaW5wdXRTbG90cyA9IHRoaXMuaW5wdXRTbG90cztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBpbnB1dFNsb3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICAvLyBpZiAoIWlucHV0U2xvdHNbaV0uY29ubmVjdFNsb3QpIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgZGVmYXVsdFZhbHVlID0gaW5wdXRTbG90c1tpXS5kZWZhdWx0VmFsdWVcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKFwiaW5wdXRTbG90OlwiLCBpbnB1dFNsb3RzW2ldLmRpc3BsYXlOYW1lKVxuICAgICAgICAgICAgaWYgKGRlZmF1bHRWYWx1ZSAhPSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICBjb2RlICs9IGAke2lucHV0U2xvdHNbaV0udmFyRGVmaW5lfSA9ICR7ZGVmYXVsdFZhbHVlfTsgLy8gU3ViR3JhcGggRGVmYXVsdFZhbHVlXFxuYDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gY29kZTtcbiAgICB9XG59XG4iXX0=