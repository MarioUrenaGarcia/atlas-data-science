---
id: prueba-de-breusch-pagan
titulo: Prueba de Breusch-Pagan
titulo_en: Breusch-Pagan test
alias:
  - prueba BP
  - prueba de Koenker
  - prueba de Breusch-Pagan-Koenker
modulo: 8
submodulo: '8.2'
orden: 18
nivel: intermedio
prerrequisitos:
  - heterocedasticidad
  - coeficiente-de-determinacion-r-cuadrada
etiquetas:
  - heterocedasticidad
  - prueba de hipótesis
  - regresión auxiliar
  - diagnóstico
resumen: >
  Prueba si la varianza del error depende linealmente de los predictores: regresa los residuos al cuadrado
  sobre ellos y compara n R² de esa regresión auxiliar con una ji cuadrada.
formula: '\text{BP} = n\,R^2_{\text{aux}} \;\overset{a}{\sim}\; \chi^2_{k}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: breusch-pagan
    forma: creciente
    nombres:
      x: edad del árbol (años)
      y: diámetro del tronco (cm)
    valores:
      intensidad: 0.5
      n: 80
    casos:
      - nombre: 'Dispersión creciente'
        descripcion: 'La variación del diámetro crece con la edad y la regresión auxiliar sube con x.'
        valores: {intensidad: 0.5, n: 80}
      - nombre: 'Varianza constante'
        descripcion: 'Con intensidad 0 la regresión auxiliar queda casi horizontal y la prueba no rechaza.'
        valores: {intensidad: 0, n: 80}
      - nombre: 'Muestra chica'
        descripcion: 'Con 20 árboles la misma heterocedasticidad es más difícil de detectar.'
        valores: {intensidad: 0.5, n: 20}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: angrist-pischke
publicado: true
---

## Intuición

Un forestal ajusta el diámetro de los troncos contra la edad de los árboles y sospecha que la variación crece con la edad: los árboles jóvenes son parecidos y los viejos muy distintos. ¿Cómo convertir esa sospecha en una prueba?

Los residuos al cuadrado son una estimación ruidosa de la varianza en cada punto. Si la varianza crece con la edad, los residuos al cuadrado también tenderán a crecer con ella. Basta entonces con una segunda regresión, llamada **auxiliar**, de los residuos al cuadrado sobre la edad. Si los predictores no explican nada de los residuos al cuadrado, la varianza parece constante; si explican una parte apreciable, hay heterocedasticidad.

La **prueba de Breusch-Pagan** mide "una parte apreciable" con la $R^2$ de esa regresión auxiliar, multiplicada por el número de observaciones para que tenga una distribución de referencia conocida.

## Definición

Sea $y_i = \mathbf{x}_i^\top\boldsymbol{\beta} + \varepsilon_i$ con residuos de mínimos cuadrados $e_i$, para $i = 1, \dots, n$. La hipótesis nula es de homocedasticidad frente a una varianza que depende linealmente de $k$ variables $z_{i1}, \dots, z_{ik}$ (usualmente, los mismos predictores):

$$H_0: \operatorname{Var}(\varepsilon_i) = \sigma^2 \qquad \text{contra} \qquad H_1: \operatorname{Var}(\varepsilon_i) = \sigma^2 h(\gamma_0 + \gamma_1 z_{i1} + \dots + \gamma_k z_{ik}),$$

donde $h$ es una función positiva y $\gamma_1, \dots, \gamma_k$ son los coeficientes de la varianza, todos cero bajo $H_0$.

En la versión estudentizada de Koenker, que no requiere errores normales:

1. Se ajusta la regresión auxiliar $e_i^2 = \gamma_0 + \gamma_1 z_{i1} + \dots + \gamma_k z_{ik} + u_i$ por mínimos cuadrados.
2. Se calcula su coeficiente de determinación $R^2_{\text{aux}}$.
3. El estadístico es $\text{BP} = n\,R^2_{\text{aux}}$, que bajo $H_0$ tiene aproximadamente distribución ji cuadrada con $k$ grados de libertad.

Se rechaza la homocedasticidad al nivel $\alpha$ si $\text{BP} > \chi^2_{k,\,1-\alpha}$, el cuantil $1 - \alpha$ de la ji cuadrada.

## Cómo usar la visualización

Arriba están los árboles con la recta ajustada; abajo, sus residuos al cuadrado contra la edad, con la recta de la regresión auxiliar. El panel da el estadístico $n R^2$ con su valor $p$, y también el de White para comparar. Los controles fijan la forma y la intensidad de la heterocedasticidad y el número de árboles. La reproducción, tras el botón de reinicio, agrega los árboles de uno en uno y la prueba se recalcula con cada uno.

Sube la intensidad y observa cómo se inclina la recta auxiliar y cae el valor $p$. Cambia la forma a "mayor en los extremos" y mira por qué una recta no capta ese patrón.

## Ejemplo

Con $n = 50$ árboles y un solo predictor, la regresión de los residuos al cuadrado sobre la edad tiene $R^2_{\text{aux}} = 0.18$.

1. Estadístico: $\text{BP} = 50 \times 0.18 = 9.0$.
2. Grados de libertad: $k = 1$, un predictor en la regresión auxiliar.
3. Valor crítico con $\alpha = 0.05$: $\chi^2_{1,\,0.95} = 3.84$.
4. Como $9.0 > 3.84$, se rechaza la homocedasticidad. El valor $p$ es $P(\chi^2_1 > 9.0) = 0.0027$.
5. Conclusión: la variación del diámetro depende de la edad; los errores estándar clásicos no son confiables.

:::figura[Varianza constante: con intensidad 0, la regresión auxiliar queda casi plana y la prueba da n R² = 0.09 con valor p 0.77.]{componente="RegressionPlayground"}
```yaml
modo: breusch-pagan
forma: creciente
nombres:
  x: edad del árbol (años)
  y: diámetro del tronco (cm)
valores:
  intensidad: 0
  n: 80
```
:::

## Propiedades

- **Regresión auxiliar lineal:** detecta varianzas que cambian de forma monótona con los predictores incluidos.
- **Versión de Koenker:** la forma $n R^2$ es robusta a errores no normales; la versión original divide los residuos por su varianza y supone normalidad.
- **Grados de libertad:** iguales al número de variables en la regresión auxiliar, sin contar la ordenada.
- **Potencia:** crece con $n$ y con la intensidad de la heterocedasticidad.
- **Prueba asintótica:** la distribución ji cuadrada es aproximada; con muestras chicas el nivel real puede diferir del nominal.

:::figura[Patrón que la recta no capta: si la dispersión es mayor en los dos extremos, la regresión auxiliar lineal queda casi plana y Breusch-Pagan da n R² = 0.02 (valor p 0.89), mientras White, que incluye x², da 26.31 (valor p menor que 0.0001).]{componente="RegressionPlayground"}
```yaml
modo: breusch-pagan
forma: en-u
nombres:
  x: edad del árbol (años)
  y: diámetro del tronco (cm)
valores:
  intensidad: 1
  n: 120
```
:::

## Errores comunes

- **Concluir homocedasticidad porque no rechaza.** La prueba solo busca dependencia lineal en las variables elegidas y puede tener poca potencia con muestras chicas.
- **Usar la $R^2$ de la regresión original.** La que importa es la de la regresión auxiliar de los residuos al cuadrado.
- **Regresar los residuos sin elevarlos al cuadrado.** Los residuos de mínimos cuadrados no están correlacionados con los predictores por construcción; su $R^2$ sería cero.
- **Tomar el rechazo como un error del modelo de la media.** Indica varianza no constante; la recta puede estar bien especificada.

:::figura[Muestra chica: con 20 árboles y la misma intensidad 0.5, el estadístico es n R² = 2.93 con valor p 0.087, sin llegar a rechazar al 5 %; la potencia baja con pocos datos.]{componente="RegressionPlayground"}
```yaml
modo: breusch-pagan
forma: creciente
nombres:
  x: edad del árbol (años)
  y: diámetro del tronco (cm)
valores:
  intensidad: 0.5
  n: 20
```
:::

## Conexiones

La prueba detecta [[heterocedasticidad]] con una regresión auxiliar cuya [[coeficiente-de-determinacion-r-cuadrada|R cuadrada]] se compara con la [[distribucion-chi-cuadrada]]. La [[prueba-de-white]] la generaliza agregando cuadrados y productos de los predictores. Si rechaza, la inferencia se corrige con [[errores-estandar-robustos-a-heterocedasticidad]].

## Formulario

:::formula[Regresión auxiliar]
$$
e_i^2 = \gamma_0 + \gamma_1 z_{i1} + \dots + \gamma_k z_{ik} + u_i
$$

- $e_i$: residuo de mínimos cuadrados de la observación $i$.
- $z_{ij}$: variable $j$ de la regresión auxiliar, usualmente un predictor.
- $\gamma_0, \dots, \gamma_k$: coeficientes de la regresión auxiliar.
- $u_i$: error de la regresión auxiliar.
:::

:::formula[Estadístico de Breusch-Pagan]
$$
\text{BP} = n\,R^2_{\text{aux}}
$$

- $n$: número de observaciones.
- $R^2_{\text{aux}}$: coeficiente de determinación de la regresión auxiliar.
:::

:::formula[Regla de decisión]
$$
\text{BP} > \chi^2_{k,\,1-\alpha}
$$

- $\chi^2_{k,\,1-\alpha}$: cuantil $1 - \alpha$ de la ji cuadrada con $k$ grados de libertad.
- $k$: número de variables de la regresión auxiliar, sin la ordenada.
- $\alpha$: nivel de significancia.
:::
