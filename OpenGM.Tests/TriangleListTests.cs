using Microsoft.VisualStudio.TestTools.UnitTesting;
using OpenTK.Graphics.OpenGL4;

namespace OpenGM.Tests;

/// <summary>
/// GraphicsManager.WriteTriangleList, which lets the browser build queue strips and fans alongside
/// triangle lists (GL.QueueTriangles). Wrong order here draws the wrong shape or flips its winding.
/// </summary>
[TestClass]
public class TriangleListTests
{
    private static GraphicsManager.Vertex[] Vertices(int n)
        => [.. Enumerable.Range(0, n).Select(i => new GraphicsManager.Vertex(new(i, 0, 0), new(1, 1, 1, 1), new(0, 0)))];

    private static int[] Convert(PrimitiveType mode, int n)
    {
        var dst = new GraphicsManager.Vertex[GraphicsManager.TriangleListLength(mode, n)];
        GraphicsManager.WriteTriangleList(mode, Vertices(n), dst);
        return [.. dst.Select(v => (int)v.pos.X)];
    }

    [TestMethod]
    public void AStripAlternatesWindingAndKeepsTheLastVertexLast()
        => CollectionAssert.AreEqual(new[] { 0, 1, 2, 2, 1, 3, 2, 3, 4 }, Convert(PrimitiveType.TriangleStrip, 5));

    [TestMethod]
    public void AFanPivotsOnItsFirstVertex()
        => CollectionAssert.AreEqual(new[] { 0, 1, 2, 0, 2, 3 }, Convert(PrimitiveType.TriangleFan, 4));

    [TestMethod]
    public void AListDropsItsTrailingPartialTriangle()
        => CollectionAssert.AreEqual(new[] { 0, 1, 2 }, Convert(PrimitiveType.Triangles, 5));

    [TestMethod]
    public void OtherKindsAreNotTriangles()
    {
        Assert.AreEqual(-1, GraphicsManager.TriangleListLength(PrimitiveType.Lines, 4));
        Assert.AreEqual(0, GraphicsManager.TriangleListLength(PrimitiveType.TriangleStrip, 2));
    }
}
