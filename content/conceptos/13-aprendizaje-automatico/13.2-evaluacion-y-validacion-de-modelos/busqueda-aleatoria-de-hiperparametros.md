---
id: busqueda-aleatoria-de-hiperparametros
titulo: Búsqueda aleatoria de hiperparámetros
titulo_en: Random search
alias:
  - random search
  - muestreo aleatorio de hiperparámetros
modulo: 13
submodulo: '13.2'
orden: 35
nivel: basico
prerrequisitos:
  - busqueda-en-rejilla-de-hiperparametros
relaciones:
  - tipo: contrasta
    id: busqueda-en-rejilla-de-hiperparametros
etiquetas:
  - hiperparámetros
  - muestreo
  - dimensión efectiva
  - presupuesto
  - selección de modelos
resumen: >
  Prueba combinaciones de hiperparámetros sorteadas al azar dentro de rangos dados. Con el mismo presupuesto
  que una rejilla, explora muchos más valores distintos de cada hiperparámetro.
formula: '\boldsymbol{\lambda}_1, \dots, \boldsymbol{\lambda}_B \sim \text{independientes en } \Lambda, \qquad P\Big(\min_{b} \text{err}(\boldsymbol{\lambda}_b) \text{ en el mejor } q\Big) = 1 - (1 - q)^{B}'
visualizacion:
  componente: HyperparameterSearch
  parametros:
    modo: aleatoria
    valores:
      lado: 3
    casos:
      - nombre: 'Nueve evaluaciones al azar'
        descripcion: 'El mismo presupuesto que una rejilla de 3 por 3, pero con nueve valores distintos del hiperparámetro importante.'
        valores: {lado: 3}
      - nombre: 'Dieciséis evaluaciones'
        descripcion: 'Con 16 puntos al azar, la probabilidad de que alguno caiga en el valle del hiperparámetro importante sube a cerca de 0.69.'
        valores: {lado: 4}
      - nombre: 'Cuatro evaluaciones'
        descripcion: 'Con un presupuesto muy pequeño, el azar puede dejar el valle sin explorar.'
        valores: {lado: 2}
referencias:
  - clave: goodfellow
  - clave: murphy
publicado: true
---

## Intuición

Con muchos hiperparámetros, suele ocurrir que solo unos pocos importan de verdad y los demás casi no cambian el resultado. Una rejilla de 3 por 3 gasta nueve evaluaciones y solo prueba tres valores del hiperparámetro importante: el presupuesto se va en combinar valores del que no importa. La búsqueda aleatoria sortea cada combinación al azar dentro de los rangos permitidos. Con las mismas nueve evaluaciones, prueba nueve valores distintos de cada hiperparámetro, y así es mucho más probable que alguno caiga cerca del mejor valor del que importa.

Además, la búsqueda aleatoria no necesita fijar de antemano cuántos valores tendrá cada eje, se puede detener o extender en cualquier momento y sus evaluaciones son independientes. Su garantía es probabilística y fácil de calcular: si el 5 % del espacio da un resultado entre los mejores, sesenta puntos al azar caen en esa zona con probabilidad de 95 %, sin importar cuántas dimensiones tenga el espacio.

Su desventaja es que no aprende de lo que va viendo: cada punto se sortea sin mirar los resultados anteriores. La optimización bayesiana corrige eso.

## Definición

:::definicion[Búsqueda aleatoria]
Se fija una distribución sobre el espacio de hiperparámetros $\Lambda$, usualmente uniforme o uniforme en escala logarítmica en cada eje. Se sortean $B$ combinaciones independientes $\boldsymbol{\lambda}_1, \dots, \boldsymbol{\lambda}_B$, se evalúa $\text{CV}(\boldsymbol{\lambda}_b)$ en cada una y se elige la de menor error.
:::

:::teorema[Garantía de cobertura]
Si una región de hiperparámetros tiene probabilidad $q$ bajo la distribución de muestreo, la probabilidad de que al menos uno de $B$ puntos caiga en ella es $1 - (1 - q)^{B}$. Para garantizar probabilidad $1 - \delta$ basta $B \ge \ln\delta / \ln(1 - q)$.
:::

:::nota[Qué representa cada elemento]
- $\Lambda$ = los rangos permitidos para cada hiperparámetro.
- $\boldsymbol{\lambda}_b$ = una combinación sorteada.
- $q$ = la fracción del espacio que da resultados buenos.
:::

:::nota[Qué hace cada parámetro]
- **Presupuesto $g^2$:** el número de evaluaciones al azar, igual al de una rejilla de $g$ por $g$. Si aumenta, la probabilidad de caer en el valle crece como $1 - (1 - q)^{B}$.
- **Semilla:** cambia qué puntos se sortean; con pocos puntos, el resultado varía mucho entre semillas.
:::

:::nota[Qué significa cada símbolo]
- $\Lambda$: espacio de hiperparámetros; $B$: número de evaluaciones; $\boldsymbol{\lambda}_b$: combinación $b$.
- $q$: probabilidad de la región buena; $\delta$: probabilidad de fallar permitida; $\ln$: logaritmo natural.
:::

## Cómo usar la visualización

El fondo es el error de validación según dos hiperparámetros, con un valle angosto en el eje horizontal, el importante. Los puntos son las combinaciones sorteadas, el naranja la mejor, y las marcas inferiores, los valores del hiperparámetro importante que se probaron. El panel cuenta cuántos valores distintos se probaron y da el mejor error. El selector permite cambiar a la rejilla con el mismo presupuesto.

Compara las marcas inferiores con las de la rejilla de 3 por 3. Cambia la semilla varias veces y observa cuánto varía el mejor error con pocos puntos. Sube el presupuesto a 16.

## Ejemplo

El valle del hiperparámetro importante, la zona donde el error es menor que 0.3, ocupa cerca del 7 % del cuadrado de búsqueda, una franja angosta alrededor de $a = 0.63$; el otro hiperparámetro casi no importa.

1. Con 9 puntos al azar, la probabilidad de que alguno caiga en el valle es $1 - 0.93^{9} \approx 0.48$.
2. La rejilla de 3 por 3 no tiene ninguna línea en el valle: su probabilidad es 0 y su mejor error es cercano a 0.74.
3. Con 16 puntos al azar: $1 - 0.93^{16} \approx 0.69$.
4. Para 95 % de probabilidad: $B \ge \ln 0.05 / \ln 0.93 \approx 41.3$, es decir, 42 puntos.
5. Repitiendo muchas veces la búsqueda con 9 puntos, el mejor error encontrado tiene una mediana cercana a 0.31, muy por debajo de los 0.74 de la rejilla con el mismo presupuesto: aunque no caiga en el valle, algún punto suele quedar cerca de él.

:::figura[Dieciséis evaluaciones al azar: dieciséis valores distintos del hiperparámetro importante; con esta semilla uno cae en el valle y el mejor error es cercano a 0.21.]{componente="HyperparameterSearch"}
```yaml
modo: aleatoria
semilla: 501865
valores:
  lado: 4
```
:::

## Propiedades

- **Más valores por eje:** con $B$ evaluaciones, cada hiperparámetro toma $B$ valores distintos, contra $B^{1/p}$ en una rejilla.
- **Dimensión efectiva:** su ventaja crece cuando solo unos pocos hiperparámetros importan.
- **Garantía independiente de la dimensión:** la probabilidad de cubrir una región depende solo de su probabilidad $q$ y de $B$.
- **Flexible:** se puede detener, extender o paralelizar sin rediseñar nada.
- **Sin memoria:** no usa los resultados anteriores para decidir dónde probar.

:::figura[Cuatro evaluaciones: con esta semilla ningún punto cae en el valle y el mejor error es cercano a 0.79; cambia la semilla para ver resultados muy distintos.]{componente="HyperparameterSearch"}
```yaml
modo: aleatoria
semilla: 501865
valores:
  lado: 2
```
:::

## Errores comunes

- **Muestrear en escala lineal parámetros que viven en escala logarítmica.** Casi todos los puntos quedarían en el extremo grande del rango.
- **Rangos demasiado amplios.** Si el buen valor está en una fracción minúscula del rango, $q$ es muy pequeño y hacen falta muchísimos puntos.
- **Confundir azar con descuido.** Se fija la semilla para que la búsqueda sea reproducible.
- **Reportar el mejor error como el esperado.** Igual que con la rejilla, es optimista sin una prueba aparte.

:::figura[Rejilla con el mismo presupuesto: la rejilla de 3 por 3 solo prueba tres valores en el eje importante y ninguno cae en el valle.]{componente="HyperparameterSearch"}
```yaml
modo: rejilla
valores:
  lado: 3
```
:::

## Conexiones

Se contrasta con la [[busqueda-en-rejilla-de-hiperparametros]] y es el punto de partida de la [[optimizacion-bayesiana-de-hiperparametros]] y de [[hyperband-y-halving-sucesivo|Hyperband]], que sortea configuraciones al azar. Su garantía es la probabilidad del complemento de $B$ fallos independientes, como en la [[distribucion-geometrica]].

## Formulario

:::formula[Probabilidad de cubrir una región]
$$
P(\text{al menos un punto en la región}) = 1 - (1 - q)^{B}
$$

- $q$: probabilidad de la región; $B$: número de puntos sorteados.
:::

:::formula[Presupuesto suficiente]
$$
B \ge \frac{\ln \delta}{\ln(1 - q)}
$$

- $\delta$: probabilidad de no caer nunca en la región; $\ln$: logaritmo natural.
:::

:::formula[Valores por eje]
$$
\text{rejilla: } B^{1/p}, \qquad \text{aleatoria: } B
$$

- $p$: número de hiperparámetros; valores distintos de cada uno que se prueban con $B$ evaluaciones.
:::
