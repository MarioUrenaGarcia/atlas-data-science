---
id: geometria-de-las-penalizaciones-l1-y-l2
titulo: Geometría de las penalizaciones L1 y L2
titulo_en: Geometry of L1 and L2 penalties
alias:
  - rombo y disco
  - forma restringida del lasso
  - por qué el lasso produce ceros
modulo: 8
submodulo: '8.3'
orden: 5
nivel: intermedio
prerrequisitos:
  - regresion-ridge
  - regresion-lasso
  - multiplicadores-de-lagrange
etiquetas:
  - regularización
  - norma L1
  - norma L2
  - optimización con restricciones
  - dispersión
resumen: >
  Ridge y lasso equivalen a minimizar la suma de cuadrados dentro de un disco o de un rombo. Las elipses de la
  pérdida tocan el rombo a menudo en una esquina, donde un coeficiente es cero; el disco no tiene esquinas.
formula: '\min_{\boldsymbol\beta}\ \lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 \ \text{ sujeto a } \ \lVert\boldsymbol\beta\rVert_q \le s,\quad q \in \{1, 2\}'
visualizacion:
  componente: RegularizationGeometry
  parametros:
    modo: geometria
    valores:
      s: 1
      b1: 2
      b2: 0.8
      rho: 0.3
referencias:
  - clave: hastie-esl
    capitulo: '3.4'
  - clave: james-isl
    capitulo: '6.2'
publicado: true
---

## Intuición

Un consultor de mercadotecnia tiene un presupuesto fijo para repartir entre dos canales de publicidad y busca el reparto que más se acerque a su plan ideal. Si el presupuesto se mide como la suma de lo gastado en cada canal, el conjunto de repartos posibles es un rombo, y muchas veces lo mejor es gastarlo todo en un solo canal. Si se midiera con la raíz de la suma de cuadrados, sería un disco, y lo mejor casi siempre repartiría algo a ambos.

Con los coeficientes de una regresión pasa lo mismo. Cada penalización equivale a un presupuesto: ridge permite los coeficientes dentro de un disco y lasso dentro de un rombo. La pérdida de mínimos cuadrados crece en elipses alrededor de la estimación sin restricción. La solución es el primer punto de la región que alcanza una elipse al crecer.

El rombo tiene esquinas sobre los ejes, y en una esquina uno de los coeficientes vale exactamente cero. Una elipse que llega desde fuera toca primero una esquina con mucha frecuencia, porque las esquinas sobresalen. El disco es redondo: la elipse lo toca en un punto genérico, donde ambos coeficientes son distintos de cero. Esa diferencia de forma explica por qué el lasso selecciona variables y ridge no.

## Definición

Para cada $\lambda \ge 0$ existe un presupuesto $s \ge 0$ tal que la regresión penalizada equivale al problema restringido

$$\hat{\boldsymbol\beta} = \arg\min_{\boldsymbol\beta}\ \lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 \quad \text{sujeto a} \quad \lVert\boldsymbol\beta\rVert_q \le s,$$

con $q = 1$ para el lasso ($\sum_j|\beta_j| \le s$, un rombo en dos dimensiones) y $q = 2$ para ridge ($\sqrt{\sum_j\beta_j^2} \le s$, un disco). Aquí $\mathbf{X}$ es la matriz de predictores estandarizados, $\mathbf{y}$ la respuesta centrada y $\lVert\cdot\rVert_q$ la norma $L_q$. El parámetro $\lambda$ es el multiplicador de Lagrange de la restricción.

Las curvas de nivel de la pérdida son las elipses $(\boldsymbol\beta - \hat{\boldsymbol\beta}^{\text{MC}})^\top\mathbf{C}(\boldsymbol\beta - \hat{\boldsymbol\beta}^{\text{MC}}) = c$, centradas en la estimación de mínimos cuadrados $\hat{\boldsymbol\beta}^{\text{MC}}$, con $\mathbf{C} = \mathbf{X}^\top\mathbf{X}/n$. Si $\hat{\boldsymbol\beta}^{\text{MC}}$ ya está dentro de la región, la restricción no actúa. Si no, la solución está en la frontera, en el punto donde una elipse es tangente a ella, o en una esquina, donde ninguna tangente está definida.

Con dos predictores estandarizados, la estimación lasso cae en la esquina $(s, 0)$ exactamente cuando $\hat{\boldsymbol\beta}^{\text{MC}}$ está en la cuña de ángulo recto con vértice en esa esquina y lados en las direcciones $(1, 1)$ y $(1, -1)$, sin importar la correlación.

## Cómo usar la visualización

Los dos paneles tienen el mismo punto de mínimos cuadrados, las mismas elipses y el mismo presupuesto $s$: a la izquierda el rombo y a la derecha el disco. Al reproducir, $s$ baja desde un valor en que nada restringe hasta el elegido, y la estimación de cada panel recorre su camino. Las cuñas sombreadas del rombo marcan todos los puntos de mínimos cuadrados cuya estimación cae en una esquina.

El punto de mínimos cuadrados se arrastra en cualquiera de los paneles. Al moverlo dentro de una cuña, la estimación lasso se queda en la esquina; al sacarlo, se desliza por una arista. En el disco, solo los puntos sobre un eje dan un coeficiente cero.

## Ejemplo

Predictores no correlacionados, mínimos cuadrados $\hat{\boldsymbol\beta}^{\text{MC}} = (2, 0.8)$ y presupuesto $s = 1$:

1. Sin correlación las elipses son círculos y la solución es el punto de la región más cercano a $(2, 0.8)$.
2. Disco: el punto más cercano está en la dirección de $(2, 0.8)$, de norma $\sqrt{4 + 0.64} = 2.154$. La estimación es $(2, 0.8)/2.154 = (0.928, 0.371)$: los dos coeficientes siguen en el modelo.
3. Rombo: la esquina $(1, 0)$ es la solución si $(2, 0.8)$ está en su cuña, es decir, si $|0.8| \le 2 - 1$. Se cumple, así que la estimación es $(1, 0)$ y el segundo coeficiente es exactamente cero.
4. Con el mismo presupuesto, el lasso elimina una variable y ridge no.

:::figura[El ejemplo: sin correlación y con s = 1, el disco da (0.928, 0.371) y el rombo la esquina (1, 0).]{componente="RegularizationGeometry"}
```yaml
modo: geometria
valores:
  s: 1
  b1: 2
  b2: 0.8
  rho: 0
```
:::

## Propiedades

- **Las esquinas son la fuente de la dispersión:** cualquier región con vértices sobre los ejes produce ceros con probabilidad positiva; las regiones suaves no.
- **Las cuñas crecen con la dimensión:** en $p$ dimensiones el rombo tiene $2p$ vértices y aristas y caras de baja dimensión sobre los subespacios coordenados, donde varios coeficientes son cero a la vez.
- **Normas con $q < 1$** tienen esquinas aún más pronunciadas, pero la región ya no es convexa y el problema tiene óptimos locales; $q = 1$ es la norma más pequeña que conserva la convexidad.
- **Correspondencia con $\lambda$:** a menor $s$, mayor $\lambda$; la relación es monótona pero depende de los datos.
- **En dos dimensiones,** las cuñas de las esquinas tienen ángulo recto para cualquier correlación entre dos predictores estandarizados, porque $(1, 1)$ y $(1, -1)$ son vectores propios de $\mathbf{C}$.

:::figura[Las cuñas no dependen de la correlación: con ρ = -0.6 y mínimos cuadrados en (2.2, 0.9), el punto sigue dentro de la cuña y el rombo da la esquina (1, 0).]{componente="RegularizationGeometry"}
```yaml
modo: geometria
valores:
  s: 1
  b1: 2.2
  b2: 0.9
  rho: -0.6
```
:::

## Errores comunes

- **Creer que el lasso siempre produce ceros.** Si el punto de mínimos cuadrados cae frente a una arista, la solución está en la arista y todos los coeficientes son distintos de cero.
- **Pensar que la restricción siempre actúa.** Si $\hat{\boldsymbol\beta}^{\text{MC}}$ ya cumple la restricción, la solución es mínimos cuadrados.
- **Leer $s$ y $\lambda$ como intercambiables entre muestras.** El presupuesto que corresponde a un $\lambda$ cambia con los datos.
- **Dibujar las curvas de nivel como círculos cuando hay correlación.** Las elipses se inclinan, y eso cambia el punto de contacto con el disco y con las aristas del rombo.

:::figura[Presupuesto holgado: con s = 3, el punto (2, 0.8) ya cumple ambas restricciones y las dos estimaciones son las de mínimos cuadrados.]{componente="RegularizationGeometry"}
```yaml
modo: geometria
valores:
  s: 3
  b1: 2
  b2: 0.8
  rho: 0.3
```
:::

## Conexiones

Esta geometría explica las diferencias entre la [[regresion-ridge]] y la [[regresion-lasso]], y la forma intermedia de la [[elastic-net]]. La equivalencia entre la forma penalizada y la restringida es una aplicación de los [[multiplicadores-de-lagrange]] y de la [[optimizacion-convexa]], y las regiones son bolas de las [[normas-vectoriales]] $L_1$ y $L_2$.

## Formulario

:::formula[Forma restringida]
$$
\hat{\boldsymbol\beta} = \arg\min_{\boldsymbol\beta}\ \lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 \quad \text{sujeto a} \quad \lVert\boldsymbol\beta\rVert_q \le s
$$

- $\mathbf{y}$: respuesta centrada.
- $\mathbf{X}$: matriz de predictores estandarizados.
- $\boldsymbol\beta$: vector de coeficientes.
- $q$: 1 para el lasso, 2 para ridge.
- $s$: presupuesto de la restricción.
:::

:::formula[Curvas de nivel de la pérdida]
$$
(\boldsymbol\beta - \hat{\boldsymbol\beta}^{\text{MC}})^\top\mathbf{C}(\boldsymbol\beta - \hat{\boldsymbol\beta}^{\text{MC}}) = c
$$

- $\hat{\boldsymbol\beta}^{\text{MC}}$: estimación de mínimos cuadrados, centro de las elipses.
- $\mathbf{C} = \mathbf{X}^\top\mathbf{X}/n$: matriz de correlaciones de los predictores.
- $c$: nivel de la pérdida.
:::

:::formula[Cuña de la esquina (s, 0)]
$$
\hat{\boldsymbol\beta}^{\text{MC}} \in \big\{(s, 0) + a(1, 1) + b(1, -1) : a, b \ge 0\big\} \iff |\hat\beta_2^{\text{MC}}| \le \hat\beta_1^{\text{MC}} - s
$$

- $s$: presupuesto del rombo.
- $a$, $b$: coeficientes no negativos que recorren la cuña.
- $\hat\beta_1^{\text{MC}}$, $\hat\beta_2^{\text{MC}}$: componentes de la estimación de mínimos cuadrados.
:::
