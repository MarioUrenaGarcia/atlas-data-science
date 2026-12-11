---
id: teorema-de-no-hay-almuerzo-gratis
titulo: Teorema de no hay almuerzo gratis
titulo_en: No free lunch theorem
alias:
  - no free lunch
  - NFL
modulo: 13
submodulo: '13.1'
orden: 17
nivel: intermedio
prerrequisitos:
  - sesgo-inductivo
relaciones:
  - tipo: relacionado
    id: navaja-de-occam-en-aprendizaje-automatico
etiquetas:
  - supuestos
  - promedio sobre problemas
  - etiquetados posibles
  - sesgo inductivo
  - teoría del aprendizaje
resumen: >
  Promediado sobre todos los problemas posibles, ningún algoritmo de aprendizaje supera a otro en los
  casos no vistos. Un algoritmo solo es mejor que otro en una clase de problemas que coincide con sus supuestos.
formula: '\frac{1}{|\mathcal{F}|}\sum_{f \in \mathcal{F}} \text{exactitud}_{\text{no vistos}}(A, f) = \frac{1}{2} \quad \text{para todo algoritmo } A'
visualizacion:
  componente: LearningTheoryViz
  parametros:
    modo: no-almuerzo
    vistos: [0, 0, 1, 1]
    valores:
      objetivo: 0
      suave: 0
    casos:
      - nombre: 'Todos los objetivos'
        descripcion: 'Sin supuestos, las 16 formas de completar las etiquetas son posibles: copiar al vecino y contradecirlo empatan en 0.5.'
        valores: {objetivo: 9, suave: 0}
      - nombre: 'Con supuesto de suavidad'
        descripcion: 'Si la etiqueta continúa al cruzar la frontera y cambia a lo más una vez, quedan 4 objetivos: copiar al vecino promedia 0.625 y contradecirlo 0.375.'
        valores: {objetivo: 0, suave: 1}
      - nombre: 'Un objetivo adverso'
        descripcion: 'En el objetivo 0000, el que contradice al vecino acierta todo y el que lo copia falla todo.'
        valores: {objetivo: 0, suave: 0}
referencias:
  - clave: murphy
  - clave: goodfellow
publicado: true
---

## Intuición

Ocho focos de un tablero están en fila; de los cuatro primeros se sabe si están encendidos y de los cuatro últimos no. Un algoritmo "razonable" supone que los focos siguientes se parecen al último que se vio. Otro, aparentemente absurdo, supone lo contrario. ¿Cuál acierta más? Si no se sabe nada del tablero, cualquier combinación de los cuatro focos desconocidos es igual de posible, y para cada combinación en que el primer algoritmo acierta hay otra, la opuesta, en que acierta el segundo. En promedio empatan.

Ese es el teorema de no hay almuerzo gratis: promediando sobre todos los problemas posibles, ningún algoritmo de aprendizaje es mejor que otro, ni siquiera mejor que adivinar al azar, en los casos que no vio. Los datos vistos no dicen nada sobre los no vistos si no se supone algo que los relacione.

El teorema no dice que el aprendizaje sea inútil. Dice que todo éxito depende de supuestos. En los problemas reales, los procesos no son arbitrarios: los focos vecinos suelen parecerse, las temperaturas cambian poco de una hora a otra. Un algoritmo cuyos supuestos coinciden con esa estructura sí gana, pero solo en los problemas que tienen esa estructura.

## Definición

:::teorema[No hay almuerzo gratis, versión finita]
Sea $\mathcal{X}$ un conjunto finito de entradas, dividido en entradas vistas $V$ y no vistas $U$, con $|U| = u$. Sea $\mathcal{F}$ el conjunto de todas las funciones objetivo $f : \mathcal{X} \to \{0, 1\}$ que coinciden con las etiquetas observadas en $V$; hay $2^{u}$. Para cualquier algoritmo $A$ que, a partir de los datos en $V$, prediga etiquetas $\hat y(x)$ en $U$,
$$
\frac{1}{|\mathcal{F}|}\sum_{f \in \mathcal{F}} \frac{1}{u}\sum_{x \in U} \mathbf{1}\{\hat y(x) = f(x)\} = \frac{1}{2}.
$$
:::

:::demostracion
Para cada $x \in U$, la mitad de las funciones de $\mathcal{F}$ tiene $f(x) = 0$ y la otra mitad $f(x) = 1$, porque las etiquetas en $U$ son libres. Sea cual sea $\hat y(x)$, acierta en exactamente la mitad de ellas. Promediando sobre $x \in U$ queda $1/2$.
:::

:::nota[Qué representa cada elemento]
- $V$ = los focos cuyo estado se conoce; $U$ = los que no.
- $\mathcal{F}$ = todas las maneras de completar los focos desconocidos.
- La exactitud promedio = qué tan bien le va al algoritmo en todos esos mundos posibles a la vez.
:::

:::nota[Qué hace cada parámetro]
- **Completación mostrada:** cuál de las $2^{u}$ posibilidades se examina; la reproducción las recorre todas.
- **Supuesto de suavidad:** si se activa, descarta los objetivos en los que la etiqueta salta al cruzar la frontera o cambia más de una vez. Con ese supuesto, copiar al vecino gana.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{X}$: conjunto de entradas; $V$: vistas; $U$: no vistas; $u = |U|$: cuántas no vistas.
- $f$: función objetivo; $\mathcal{F}$: todas las compatibles con lo visto; $|\mathcal{F}| = 2^{u}$.
- $\hat y(x)$: predicción del algoritmo; $\mathbf{1}\{\cdot\}$: indicadora.
:::

## Cómo usar la visualización

La fila de arriba son los ocho puntos: cuatro vistos a la izquierda y cuatro sin ver en la zona sombreada, con la completación actual del objetivo. Las dos filas siguientes son las predicciones de dos algoritmos: uno copia la etiqueta del último punto visto y otro la contradice. Abajo, una pareja de barras por objetivo da la exactitud de cada algoritmo en los puntos sin ver; la línea punteada es 0.5. La reproducción recorre las 16 completaciones.

Recorre todas y comprueba que las dos exactitudes promedio valen 0.5. Activa el supuesto de suavidad y observa qué objetivos quedan y cómo cambia el promedio. Busca un objetivo en que el algoritmo "absurdo" gane.

## Ejemplo

Se ven cuatro focos y quedan tres desconocidos. Un algoritmo predice "encendido" para los tres.

1. Hay $2^{3} = 8$ maneras de completar los tres focos.
2. El número de completaciones en las que el algoritmo acierta exactamente $k$ focos es $\binom{3}{k}$: 1 con cero aciertos, 3 con uno, 3 con dos y 1 con tres.
3. Exactitud promedio: $\frac{1}{8}\big(1 \cdot 0 + 3 \cdot \tfrac{1}{3} + 3 \cdot \tfrac{2}{3} + 1 \cdot 1\big) = \frac{1 + 2 + 1}{8} = 0.5$.
4. Un algoritmo que predice "apagado" para los tres obtiene la misma cuenta con los papeles invertidos: también 0.5.
5. Si se supone que los tres focos desconocidos siguen al último visto, que estaba encendido, solo queda una completación posible y el algoritmo acierta los tres. El supuesto, no los datos, hizo la diferencia.

:::figura[Con supuesto de suavidad: quedan cuatro objetivos compatibles y copiar al vecino promedia 0.625 contra 0.375 de contradecirlo.]{componente="LearningTheoryViz"}
```yaml
modo: no-almuerzo
vistos: [0, 0, 1, 1]
valores:
  objetivo: 1
  suave: 1
```
:::

## Propiedades

- **Empate universal:** promediado uniformemente sobre todos los objetivos, cualquier algoritmo tiene exactitud $1/2$ en los casos no vistos.
- **Ganar aquí es perder allá:** si un algoritmo supera al azar en algunos objetivos, queda por debajo en otros, de modo que el promedio no cambia.
- **Los supuestos rompen el empate:** al restringir o ponderar los objetivos posibles, un algoritmo cuyo sesgo inductivo coincide con la restricción puede ganar.
- **Lo visto no cuenta:** el teorema habla de los casos fuera de la muestra; en los vistos, cualquier algoritmo puede acertar todo.
- **Vale para optimización:** existe una versión análoga para algoritmos de búsqueda promediados sobre todas las funciones objetivo.

:::figura[Otra muestra vista: con los cuatro primeros puntos encendidos, el empate sin supuestos se mantiene en 0.5 para ambos algoritmos.]{componente="LearningTheoryViz"}
```yaml
modo: no-almuerzo
vistos: [1, 1, 1, 1]
valores:
  objetivo: 5
  suave: 0
```
:::

## Errores comunes

- **Concluir que todos los algoritmos son iguales en la práctica.** El teorema promedia sobre todos los problemas, incluidos los que nunca aparecen; en problemas reales con estructura, unos algoritmos son mejores.
- **Creer que existe un algoritmo universalmente superior.** Cualquier afirmación de superioridad depende de una clase de problemas.
- **Pensar que más datos lo resuelven.** El empate se refiere a los casos no vistos, sin importar cuántos se hayan visto.
- **Confundirlo con un resultado sobre el error de entrenamiento.** Habla exclusivamente de generalización.

:::figura[Objetivo adverso: en la completación 0000 el algoritmo que contradice al vecino acierta los cuatro puntos y el que lo copia, ninguno.]{componente="LearningTheoryViz"}
```yaml
modo: no-almuerzo
vistos: [0, 0, 1, 1]
valores:
  objetivo: 0
  suave: 0
```
:::

## Conexiones

Formaliza por qué todo aprendizaje necesita un [[sesgo-inductivo]] y por qué la [[navaja-de-occam-en-aprendizaje-automatico|navaja de Occam]] es un supuesto y no una ley. Su cuenta usa la [[distribucion-binomial]] de los aciertos sobre objetivos al azar. Las garantías positivas, como el [[aprendizaje-pac]], evitan el teorema restringiendo la familia de hipótesis.

## Formulario

:::formula[Empate promedio]
$$
\frac{1}{|\mathcal{F}|}\sum_{f \in \mathcal{F}} \frac{1}{u}\sum_{x \in U} \mathbf{1}\{\hat y(x) = f(x)\} = \frac{1}{2}
$$

- $\mathcal{F}$: objetivos compatibles con lo visto; $U$: entradas no vistas; $u$: cuántas son; $\hat y(x)$: predicción.
:::

:::formula[Número de objetivos posibles]
$$
|\mathcal{F}| = 2^{u}
$$

- $u$: número de entradas no vistas con etiqueta binaria libre.
:::

:::formula[Aciertos por objetivo]
$$
\#\{f : \text{exactamente } k \text{ aciertos}\} = \binom{u}{k}
$$

- $k$: número de aciertos entre los $u$ puntos no vistos; $\binom{u}{k}$: coeficiente binomial.
:::
