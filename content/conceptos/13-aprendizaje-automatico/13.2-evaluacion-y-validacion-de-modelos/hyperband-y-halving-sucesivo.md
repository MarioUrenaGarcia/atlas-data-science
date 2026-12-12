---
id: hyperband-y-halving-sucesivo
titulo: Hyperband y halving sucesivo
titulo_en: Hyperband and successive halving
alias:
  - successive halving
  - reducción sucesiva a la mitad
  - Hyperband
modulo: 13
submodulo: '13.2'
orden: 37
nivel: avanzado
prerrequisitos:
  - busqueda-aleatoria-de-hiperparametros
relaciones:
  - tipo: relacionado
    id: optimizacion-bayesiana-de-hiperparametros
etiquetas:
  - hiperparámetros
  - presupuesto
  - parada temprana
  - asignación de recursos
  - selección de modelos
resumen: >
  Entrena muchas configuraciones con poco presupuesto, descarta las peores y da más presupuesto a las que
  sobreviven, hasta quedarse con una. Hyperband repite el procedimiento con distintos equilibrios entre cantidad y presupuesto.
formula: 'n_r = \Big\lfloor \frac{N}{\eta^{r}} \Big\rfloor, \qquad b_r = b_0\,\eta^{r}, \qquad \text{costo por ronda} \approx N\,b_0'
visualizacion:
  componente: HyperparameterSearch
  parametros:
    modo: halving
    valores:
      configuraciones: 27
      eta: 3
    casos:
      - nombre: 'Veintisiete configuraciones'
        descripcion: 'Con N = 27 y η = 3 hay cuatro rondas de 27, 9, 3 y 1 configuraciones; se usa un presupuesto de 108 contra 729 de entrenar todas al máximo, y aquí gana la mejor.'
        valores: {configuraciones: 27, eta: 3}
      - nombre: 'Ochenta y una configuraciones'
        descripcion: 'Con N = 81 se gastan 405 unidades contra 6561, pero la mejor configuración real arranca lenta y cae en la primera poda.'
        valores: {configuraciones: 81, eta: 3}
      - nombre: 'Reducción a la mitad'
        descripcion: 'Con η = 2 y 16 configuraciones hay cinco rondas y cada poda descarta solo la mitad; aun así la mejor real cae en la segunda poda.'
        valores: {configuraciones: 16, eta: 2}
referencias:
  - clave: murphy
  - clave: goodfellow
publicado: true
---

## Intuición

Una carrera de selección para un equipo de remo convoca a 27 aspirantes. Hacer que todos entrenen un año completo antes de decidir sería carísimo. En lugar de eso, todos reman una semana, y pasa solo el tercio con mejores tiempos. Esos nueve entrenan tres semanas; pasan tres, que entrenan nueve semanas, y al final queda uno, que entrena 27. Casi todo el tiempo de entrenamiento se dedica a los aspirantes prometedores.

El halving sucesivo hace lo mismo con configuraciones de hiperparámetros. El presupuesto puede ser épocas de entrenamiento, número de ejemplos o tiempo. Una configuración que, tras pocas épocas, va muy por detrás de las demás rara vez termina siendo la mejor, así que se descarta pronto. El riesgo es el aspirante que arranca lento pero termina primero: con presupuesto pequeño parece malo y se elimina.

Hyperband resuelve el dilema de cuántas configuraciones convocar. Muchas configuraciones con poco presupuesto inicial exploran más, pero arriesgan eliminar a las lentas; pocas con mucho presupuesto son más seguras, pero exploran menos. Hyperband corre varias versiones del halving, desde la más agresiva hasta una que entrena unas pocas al máximo, y se queda con el mejor resultado de todas.

## Definición

:::definicion[Halving sucesivo]
Se sortean $N$ configuraciones y se fija un presupuesto inicial $b_0$ y un factor $\eta \ge 2$. En la ronda $r = 0, 1, \dots$ se entrenan las $n_r$ configuraciones que siguen en carrera con presupuesto $b_r = b_0\,\eta^{r}$, se evalúan y se conservan las $\lfloor n_r/\eta \rfloor$ mejores, de modo que $n_r = \lfloor N / \eta^{r} \rfloor$. Termina cuando queda una configuración.
:::

:::definicion[Hyperband]
Con presupuesto máximo $R$ y $s_{\max} = \lfloor \log_\eta R \rfloor$, para cada $s = s_{\max}, \dots, 0$ se corre un halving sucesivo, llamado corchete, con
$$
n = \Big\lceil \frac{s_{\max} + 1}{s + 1}\,\eta^{s} \Big\rceil \text{ configuraciones y presupuesto inicial } b_0 = R\,\eta^{-s},
$$
y se elige la mejor configuración de todos los corchetes.
:::

:::nota[Qué representa cada elemento]
- $N$ = configuraciones sorteadas al principio, como en la búsqueda aleatoria.
- $b_r$ = cuánto se entrena cada sobreviviente en la ronda $r$.
- $\eta$ = cuántas veces se reduce el grupo y crece el presupuesto en cada ronda.
:::

:::nota[Qué hace cada parámetro]
- **$N$, configuraciones iniciales:** si aumenta, se explora más, pero cada poda se hace con presupuestos pequeños y es más fácil eliminar a una configuración lenta.
- **$\eta$, factor de reducción:** si aumenta, cada poda es más drástica y hay menos rondas; con $\eta = 2$ se descarta la mitad en cada ronda.
- **Semilla:** cambia las curvas de pérdida de las configuraciones.
:::

:::nota[Qué significa cada símbolo]
- $N$: configuraciones iniciales; $r$: número de ronda; $n_r$: configuraciones en la ronda $r$; $b_0$: presupuesto inicial; $b_r$: presupuesto en la ronda $r$.
- $\eta$: factor de reducción; $\lfloor\cdot\rfloor$, $\lceil\cdot\rceil$: redondeo hacia abajo y hacia arriba.
- $R$: presupuesto máximo; $s$: índice del corchete; $s_{\max}$: corchete más agresivo; $\log_\eta$: logaritmo en base $\eta$.
:::

## Cómo usar la visualización

Cada línea es la pérdida de validación de una configuración contra el logaritmo del presupuesto: baja al entrenar más, hacia un piso propio de cada configuración. Las naranjas siguen en carrera, las grises fueron eliminadas y la punteada es la de menor piso, la mejor real. La vista abre en la última ronda; el botón de reinicio vuelve a la primera y cada paso de la reproducción hace una ronda. El panel da el presupuesto usado frente al de entrenar todas al máximo, y compara la ganadora con la mejor real.

Reproduce con 27 configuraciones y lee el presupuesto usado. Carga el caso de 81 configuraciones y sigue la línea punteada hasta su eliminación. Cambia la semilla varias veces y cuenta cuántas veces gana la mejor real.

## Ejemplo

Se buscan hiperparámetros con $N = 27$ configuraciones, $\eta = 3$ y presupuesto inicial de 1 época.

1. Ronda 0: 27 configuraciones con 1 época: 27 épocas.
2. Ronda 1: las 9 mejores con 3 épocas: 27 épocas. Ronda 2: 3 con 9 épocas: 27. Ronda 3: 1 con 27 épocas: 27.
3. Total: $4 \times 27 = 108$ épocas, contra $27 \times 27 = 729$ de entrenar todas al máximo: cerca del 15 %.
4. Hyperband con $R = 27$ tiene $s_{\max} = 3$ y cuatro corchetes: 27 configuraciones desde 1 época, 12 desde 3, 6 desde 9 y 4 directamente con 27.
5. Sus costos son 108, $12 \cdot 3 + 4 \cdot 9 + 1 \cdot 27 = 99$, $6 \cdot 9 + 2 \cdot 27 = 108$ y $4 \cdot 27 = 108$: 423 épocas en total, todavía menos que 729, y con 49 configuraciones probadas.

:::figura[Halving sucesivo con 27 configuraciones: cuatro rondas de 27, 9, 3 y 1; se usan 108 épocas de 729 y, con esta semilla, la ganadora es la de menor pérdida final posible, 0.119.]{componente="HyperparameterSearch"}
```yaml
modo: halving
valores:
  configuraciones: 27
  eta: 3
```
:::

## Propiedades

- **Costo por ronda constante:** cada ronda gasta cerca de $N b_0$, así que el total es del orden de $N b_0 \log_\eta N$, frente a $N b_0 \eta^{\log_\eta N} = N^2 b_0$ de entrenar todas al máximo.
- **Paralelizable:** dentro de cada ronda las configuraciones se entrenan de forma independiente.
- **Supone que el orden temprano predice el final:** funciona cuando las curvas de pérdida casi no se cruzan.
- **Hyperband es robusto:** cubre desde la exploración agresiva hasta la búsqueda aleatoria con presupuesto completo, sin saber cuál conviene.
- **Combinable:** las configuraciones se pueden proponer con optimización bayesiana en lugar de al azar.

:::figura[Ochenta y una configuraciones: se usan 405 épocas de 6561, pero la mejor real arranca lenta, con pérdida 0.956 tras una época, y cae en la primera poda; gana una con pérdida final 0.157 contra 0.103 posible.]{componente="HyperparameterSearch"}
```yaml
modo: halving
valores:
  configuraciones: 81
  eta: 3
```
:::

## Errores comunes

- **Suponer que la ganadora es la mejor.** Es la mejor entre las que sobrevivieron; una configuración lenta pudo eliminarse pronto.
- **Usar un presupuesto inicial demasiado pequeño.** Si tras una época todas las pérdidas son casi iguales o muy ruidosas, la primera poda es casi al azar.
- **Comparar configuraciones con distinto presupuesto.** Las pérdidas solo se comparan dentro de una misma ronda.
- **Olvidar la evaluación final.** El error de la ganadora en validación es optimista; se reporta el de una prueba aparte.

:::figura[Reducción a la mitad: con 16 configuraciones y η = 2 hay cinco rondas; la mejor real sobrevive a la primera poda pero cae en la segunda, y gana una con pérdida final 0.127 contra 0.113 posible.]{componente="HyperparameterSearch"}
```yaml
modo: halving
valores:
  configuraciones: 16
  eta: 2
```
:::

## Conexiones

Sortea sus configuraciones como la [[busqueda-aleatoria-de-hiperparametros]] y puede combinarse con la [[optimizacion-bayesiana-de-hiperparametros]] para proponerlas. Las curvas de pérdida contra presupuesto se parecen a las [[curvas-de-aprendizaje]], que también miden el error al crecer los recursos. El error de la configuración ganadora se reporta honestamente con una [[validacion-por-retencion-hold-out|retención]] aparte o con [[validacion-cruzada-anidada|validación anidada]].

## Formulario

:::formula[Rondas del halving sucesivo]
$$
n_r = \Big\lfloor \frac{N}{\eta^{r}} \Big\rfloor, \qquad b_r = b_0\,\eta^{r}
$$

- $N$: configuraciones iniciales; $r$: ronda; $n_r$: sobrevivientes; $b_0$: presupuesto inicial; $b_r$: presupuesto de la ronda; $\eta$: factor de reducción; $\lfloor\cdot\rfloor$: redondeo hacia abajo.
:::

:::formula[Costo total]
$$
\sum_{r} n_r\,b_r \approx N\,b_0\,(\log_\eta N + 1)
$$

- Cada ronda cuesta cerca de $N b_0$; $\log_\eta N + 1$: número de rondas; $\log_\eta$: logaritmo en base $\eta$.
:::

:::formula[Corchetes de Hyperband]
$$
n_s = \Big\lceil \frac{s_{\max} + 1}{s + 1}\,\eta^{s} \Big\rceil, \qquad b_{0,s} = R\,\eta^{-s}, \qquad s_{\max} = \lfloor \log_\eta R \rfloor
$$

- $s$: índice del corchete; $n_s$: configuraciones iniciales del corchete; $b_{0,s}$: su presupuesto inicial; $R$: presupuesto máximo; $\lceil\cdot\rceil$: redondeo hacia arriba.
:::
